import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import type { Express, NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import {
  getPublicCmsPayload,
  hashPassword,
  IS_SERVERLESS,
  loadDatabase,
  saveDatabase,
  toPublicAdminUser,
  UPLOADS_DIR,
  verifyPassword,
} from './cmsStore.ts';
import type { AdminUserRecord, DatabaseSchema } from './cmsStore.ts';
import type {
  AdminRole,
  AdminSessionRecord,
  AuditActionCategory,
  AuditLogEntry,
  CmsBlogPost,
  CmsCustomPage,
  CmsGalleryItem,
  CmsMediaItem,
  CmsPageSection,
  CmsProduct,
  CmsService,
  CmsTestimonial,
  ContactRecord,
  OrderLineItem,
  OrderRecord,
  PaymentStatus,
  SubscriberRecord,
} from '../src/types/cms.ts';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESERVED_SLUGS = new Set([
  'admin',
  'about-us',
  'our-products',
  'our-produce',
  'gallery',
  'blog',
  'contact-us',
  'api',
  'uploads',
]);
const VALID_ROLES: AdminRole[] = ['super_admin', 'admin', 'content_editor', 'finance_manager'];
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

interface AdminSession {
  sessionId: string;
  adminId: string;
  name: string;
  email: string;
  role: AdminRole;
  isEnvOwner: boolean;
  expiresAt: number;
}

interface SignedTokenPayload {
  sid: string;
  aid: string;
  name: string;
  email: string;
  role: AdminRole;
  env: boolean;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  adminSession?: AdminSession;
}

function getGeminiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY || '',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getEnvAdminPasscode(): string {
  const raw = String(process.env.ADMIN_PASSCODE || '').trim();
  if (!raw || /^(MY_|YOUR_|REPLACE_|CHANGE_ME)/i.test(raw)) return '';
  return raw;
}

function getSigningSecret(db: DatabaseSchema): string {
  const envSecret = String(process.env.SESSION_SECRET || '').trim();
  if (envSecret && !/^(MY_|YOUR_|REPLACE_|CHANGE_ME)/i.test(envSecret)) {
    return envSecret;
  }
  const passcode = getEnvAdminPasscode();
  if (passcode) return passcode;
  if (db.sessionSecret) return db.sessionSecret;
  return 'vil-fallback-hmac-key';
}

function signSessionToken(payload: SignedTokenPayload, db: DatabaseSchema): string {
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', getSigningSecret(db))
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

function verifySessionToken(token: string, db: DatabaseSchema): AdminSession | null {
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const [payloadB64, sigB64] = parts;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret(db))
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  let parsed: SignedTokenPayload;
  try {
    parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as SignedTokenPayload;
  } catch {
    return null;
  }

  if (!parsed || !parsed.sid || !parsed.aid || typeof parsed.exp !== 'number') return null;
  if (Date.now() > parsed.exp) return null;

  if (Array.isArray(db.revokedSessionIds) && db.revokedSessionIds.includes(parsed.sid)) {
    return null;
  }

  if (!parsed.env && parsed.aid !== 'legacy-admin') {
    const user = db.adminUsers.find((u) => u.id === parsed.aid);
    if (!user || !user.active) return null;
    return {
      sessionId: parsed.sid,
      adminId: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isEnvOwner: false,
      expiresAt: parsed.exp,
    };
  }

  return {
    sessionId: parsed.sid,
    adminId: parsed.aid,
    name: parsed.name,
    email: parsed.email,
    role: VALID_ROLES.includes(parsed.role) ? parsed.role : 'super_admin',
    isEnvOwner: Boolean(parsed.env),
    expiresAt: parsed.exp,
  };
}

function revokeSessionId(db: DatabaseSchema, sessionId: string): void {
  if (!sessionId) return;
  const list = Array.isArray(db.revokedSessionIds) ? db.revokedSessionIds : [];
  if (!list.includes(sessionId)) {
    list.push(sessionId);
  }
  if (list.length > 500) {
    db.revokedSessionIds = list.slice(-500);
  } else {
    db.revokedSessionIds = list;
  }
}

function makeRef(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  const stamp = Date.now().toString().slice(-4);
  return `${prefix}-${stamp}-${rand}`;
}

function getClientIp(req: Request): string {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0]?.trim();
  const raw = fwd || req.socket?.remoteAddress || 'unknown';
  return raw.replace(/^::ffff:/, '').slice(0, 64);
}

function parseDeviceSummary(userAgent: string): string {
  const ua = userAgent || '';
  const isMobile = /Mobile|Android|iPhone|iPad|iPod/i.test(ua);
  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';
  return `${browser} • ${isMobile ? 'Mobile' : 'Desktop'}`;
}

function createAdminSessionAndRecord(
  db: DatabaseSchema,
  req: Request,
  actor: Omit<AdminSession, 'sessionId' | 'expiresAt'>
): { token: string; session: AdminSession } {
  const sessionId = makeRef('SES');
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const session: AdminSession = {
    ...actor,
    sessionId,
    expiresAt,
  };

  const token = signSessionToken(
    {
      sid: sessionId,
      aid: actor.adminId,
      name: actor.name,
      email: actor.email,
      role: actor.role,
      env: actor.isEnvOwner,
      exp: expiresAt,
    },
    db
  );

  const now = new Date().toISOString();
  const sessionRec: AdminSessionRecord = {
    id: sessionId,
    actorId: actor.adminId,
    actorName: actor.name,
    actorEmail: actor.email,
    actorRole: actor.role,
    ipAddress: getClientIp(req),
    device: parseDeviceSummary(String(req.headers['user-agent'] || '')),
    enteredAt: now,
    lastActiveAt: now,
    actionsCount: 1,
  };
  db.adminSessions.unshift(sessionRec);
  if (db.adminSessions.length > 500) db.adminSessions.length = 500;

  const entry: AuditLogEntry = {
    id: makeRef('AUD'),
    sessionId,
    actorId: actor.adminId,
    actorName: actor.name,
    actorEmail: actor.email,
    actorRole: actor.role,
    category: 'auth',
    action: 'ENTERED_ADMIN_PORTAL',
    resource: '/admin',
    details: `${actor.name} (${actor.role}) signed in to the Admin CMS Portal.`,
    ipAddress: sessionRec.ipAddress,
    timestamp: now,
  };
  db.auditLogs.unshift(entry);
  if (db.auditLogs.length > 2000) db.auditLogs.length = 2000;

  return { token, session };
}

function recordAdminAudit(
  db: DatabaseSchema,
  session: AdminSession,
  req: Request,
  info: {
    category: AuditActionCategory;
    action: string;
    resource: string;
    details: string;
  }
): void {
  const now = new Date().toISOString();
  const entry: AuditLogEntry = {
    id: makeRef('AUD'),
    sessionId: session.sessionId,
    actorId: session.adminId,
    actorName: session.name,
    actorEmail: session.email,
    actorRole: session.role,
    category: info.category,
    action: info.action,
    resource: info.resource.slice(0, 140),
    details: info.details.slice(0, 500),
    ipAddress: getClientIp(req),
    timestamp: now,
  };
  db.auditLogs.unshift(entry);
  if (db.auditLogs.length > 2000) db.auditLogs.length = 2000;

  const sRec = db.adminSessions.find((s) => s.id === session.sessionId);
  if (sRec) {
    sRec.lastActiveAt = now;
    sRec.actionsCount = (sRec.actionsCount || 0) + 1;
  }
}

function markAdminSessionLeft(
  db: DatabaseSchema,
  session: AdminSession,
  req: Request,
  reason: string
): void {
  const now = new Date().toISOString();
  const sRec = db.adminSessions.find((s) => s.id === session.sessionId);
  if (sRec) {
    sRec.leftAt = now;
    sRec.lastActiveAt = now;
    sRec.leaveReason = reason.slice(0, 80);
    const enteredMs = new Date(sRec.enteredAt).getTime();
    if (!Number.isNaN(enteredMs)) {
      sRec.durationSeconds = Math.max(0, Math.round((Date.now() - enteredMs) / 1000));
    }
  }

  recordAdminAudit(db, session, req, {
    category: 'auth',
    action: reason === 'Signed Out' ? 'SIGNED_OUT' : 'LEFT_ADMIN_PAGE',
    resource: '/admin',
    details: `${session.name} left the Admin Portal (${reason}).`,
  });
}

function requireAdminAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ ok: false, error: 'Admin authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const db = loadDatabase();
  const session = token ? verifySessionToken(token, db) : null;
  if (!session) {
    res.status(401).json({ ok: false, error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.adminSession = session;
  next();
}

function requireRole(allowed: AdminRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const role = req.adminSession?.role;
    if (!role || !allowed.includes(role)) {
      res.status(403).json({
        ok: false,
        error:
          allowed.length === 1 && allowed[0] === 'super_admin'
            ? 'Super Admin permission required for this action.'
            : 'Your admin role does not have permission for this action.',
      });
      return;
    }
    next();
  };
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

function isSafeImageSrc(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeLink(href: string): boolean {
  const trimmed = href.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizePath(p: unknown): string {
  const raw = String(p ?? '/').trim();
  if (!raw.startsWith('/') || raw.startsWith('//')) return '/';
  return raw.slice(0, 160);
}

function parseJsonOrTextBody(body: unknown): Record<string, unknown> {
  if (body && typeof body === 'object') return body as Record<string, unknown>;
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      if (parsed && typeof parsed === 'object') return parsed as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return {};
}

function attachVisitorActivity(
  db: DatabaseSchema,
  req: Request,
  sessionId: string,
  pagePath: string,
  action: string,
  visitorLabel?: string
): void {
  if (!sessionId || sessionId.length < 6) return;
  const now = new Date().toISOString();
  let rec = db.visitorSessions.find((v) => v.id === sessionId);
  if (!rec) {
    rec = {
      id: sessionId.slice(0, 64),
      visitorLabel: (visitorLabel || 'Website Visitor').slice(0, 120),
      ipAddress: getClientIp(req),
      device: parseDeviceSummary(String(req.headers['user-agent'] || '')),
      entryPage: pagePath,
      lastPage: pagePath,
      enteredAt: now,
      lastActiveAt: now,
      activities: [],
    };
    db.visitorSessions.unshift(rec);
    if (db.visitorSessions.length > 1000) db.visitorSessions.length = 1000;
  } else {
    rec.lastActiveAt = now;
    rec.lastPage = pagePath;
    if (visitorLabel && visitorLabel !== 'Website Visitor') {
      rec.visitorLabel = visitorLabel.slice(0, 120);
    }
    rec.leftAt = undefined;
  }

  const lastAct = rec.activities[rec.activities.length - 1];
  const isDuplicateRecent =
    lastAct &&
    lastAct.path === pagePath &&
    lastAct.action === action &&
    Date.now() - new Date(lastAct.timestamp).getTime() < 2000;

  if (!isDuplicateRecent && rec.activities.length < 100) {
    rec.activities.push({
      path: pagePath,
      action: action.slice(0, 180),
      timestamp: now,
    });
  }
}

export function createApiApp(): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '8mb' }));
  app.use(express.text({ type: 'text/plain', limit: '64kb' }));

  // Ensure DB and uploads directory exist on boot
  loadDatabase();
  app.use('/uploads', express.static(UPLOADS_DIR));

  // Deployment readiness health check
  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      ok: true,
      status: 'healthy',
      mode: IS_SERVERLESS ? 'serverless' : 'standalone',
      timestamp: new Date().toISOString(),
    });
  });

  // =========================================================================
  // 1. PUBLIC CMS CONTENT & VISITOR TELEMETRY FOR AUDIT TRAIL
  // =========================================================================
  app.get('/api/cms/public', (_req, res) => {
    const db = loadDatabase();
    res.status(200).json({
      ok: true,
      data: getPublicCmsPayload(db),
    });
  });

  app.post('/api/analytics/visit', (req, res) => {
    const body = parseJsonOrTextBody(req.body);
    const sessionId = String(body.sessionId ?? '').trim().slice(0, 64);
    const pagePath = sanitizePath(body.path);
    const action = String(body.action ?? `Viewed ${pagePath}`).trim().slice(0, 160);
    const visitorLabel = body.visitorLabel ? String(body.visitorLabel).trim().slice(0, 120) : undefined;

    if (!sessionId || sessionId.length < 6) {
      res.status(200).json({ ok: true });
      return;
    }

    const db = loadDatabase();
    attachVisitorActivity(db, req, sessionId, pagePath, action, visitorLabel);
    saveDatabase(db);
    res.status(200).json({ ok: true });
  });

  app.post('/api/analytics/leave', (req, res) => {
    const body = parseJsonOrTextBody(req.body);
    const sessionId = String(body.sessionId ?? '').trim().slice(0, 64);
    const lastPage = sanitizePath(body.lastPage || body.path);

    if (!sessionId || sessionId.length < 6) {
      res.status(200).json({ ok: true });
      return;
    }

    const db = loadDatabase();
    const rec = db.visitorSessions.find((v) => v.id === sessionId);
    if (rec) {
      const now = new Date().toISOString();
      rec.leftAt = now;
      rec.lastActiveAt = now;
      rec.lastPage = lastPage;
      const enteredMs = new Date(rec.enteredAt).getTime();
      if (!Number.isNaN(enteredMs)) {
        rec.durationSeconds = Math.max(0, Math.round((Date.now() - enteredMs) / 1000));
      }
      if (rec.activities.length < 100) {
        rec.activities.push({
          path: lastPage,
          action: 'Left website',
          timestamp: now,
        });
      }
      saveDatabase(db);
    }
    res.status(200).json({ ok: true });
  });

  // =========================================================================
  // 2. MULTI-ADMIN AUTHENTICATION & FIRST-RUN SUPER ADMIN SETUP
  // =========================================================================
  app.get('/api/admin/auth/status', (req, res) => {
    const db = loadDatabase();
    const envPasscode = getEnvAdminPasscode();
    const hasUsers = db.adminUsers.length > 0;
    const hasLegacyCred = Boolean(db.adminCredential);
    const isClaimed = Boolean(envPasscode || hasUsers || hasLegacyCred);

    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const session = token ? verifySessionToken(token, db) : null;

    res.status(200).json({
      ok: true,
      isClaimed,
      hasUsers,
      usingEnvPasscode: Boolean(envPasscode),
      authenticated: Boolean(session),
      currentUser: session
        ? {
            id: session.adminId,
            name: session.name,
            email: session.email,
            role: session.role,
            isEnvOwner: session.isEnvOwner,
          }
        : null,
    });
  });

  const handleFirstRunSetup = (req: Request, res: Response) => {
    const db = loadDatabase();
    const envPasscode = getEnvAdminPasscode();
    if (envPasscode || db.adminUsers.length > 0 || db.adminCredential) {
      res.status(403).json({
        ok: false,
        error: 'Admin portal has already been initialized. Please sign in.',
      });
      return;
    }

    const name = String(req.body?.name ?? 'Primary Super Admin').trim().slice(0, 100);
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? req.body?.passcode ?? '').trim();

    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid admin email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({
        ok: false,
        error: 'Please choose an admin password of at least 6 characters.',
      });
      return;
    }

    const now = new Date().toISOString();
    const newAdmin: AdminUserRecord = {
      id: makeRef('ADM').toLowerCase(),
      name: name || 'Primary Super Admin',
      email,
      role: 'super_admin',
      active: true,
      password: hashPassword(password),
      createdAt: now,
      lastLoginAt: now,
      createdBy: 'initial-setup',
    };

    db.adminUsers.push(newAdmin);
    const { token } = createAdminSessionAndRecord(db, req, {
      adminId: newAdmin.id,
      name: newAdmin.name,
      email: newAdmin.email,
      role: newAdmin.role,
      isEnvOwner: false,
    });
    saveDatabase(db);

    res.status(200).json({
      ok: true,
      token,
      user: toPublicAdminUser(newAdmin),
      message: 'Super Admin account created and signed in.',
    });
  };

  app.post('/api/admin/auth/setup', handleFirstRunSetup);
  app.post('/api/admin/auth/claim', handleFirstRunSetup);

  app.post('/api/admin/auth/login', (req, res) => {
    const db = loadDatabase();
    const envPasscode = getEnvAdminPasscode();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? req.body?.passcode ?? '').trim();

    if (!password) {
      res.status(400).json({ ok: false, error: 'Please enter your password.' });
      return;
    }

    // 1. Named Admin Users (email + password)
    if (email) {
      const user = db.adminUsers.find((u) => u.email.toLowerCase() === email);
      if (user) {
        if (!user.active) {
          res.status(403).json({
            ok: false,
            error: 'This admin account has been deactivated. Contact a Super Admin.',
          });
          return;
        }
        if (verifyPassword(password, user.password)) {
          user.lastLoginAt = new Date().toISOString();
          const { token } = createAdminSessionAndRecord(db, req, {
            adminId: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            isEnvOwner: false,
          });
          saveDatabase(db);
          res.status(200).json({
            ok: true,
            token,
            user: toPublicAdminUser(user),
          });
          return;
        }
        res.status(401).json({ ok: false, error: 'Invalid email or password.' });
        return;
      }
    }

    // 2. ADMIN_PASSCODE environment secret override (Owner Super Admin)
    if (envPasscode) {
      const a = Buffer.from(password);
      const b = Buffer.from(envPasscode);
      const match = a.length === b.length && crypto.timingSafeEqual(a, b);
      if (match) {
        const ownerEmail = email || db.settings.primaryEmail || 'owner@valueingredientsltd.ng';
        const { token } = createAdminSessionAndRecord(db, req, {
          adminId: 'env-owner',
          name: 'Owner (Super Admin)',
          email: ownerEmail,
          role: 'super_admin',
          isEnvOwner: true,
        });
        saveDatabase(db);
        res.status(200).json({
          ok: true,
          token,
          user: {
            id: 'env-owner',
            name: 'Owner (Super Admin)',
            email: ownerEmail,
            role: 'super_admin' as AdminRole,
            active: true,
            createdAt: new Date().toISOString(),
          },
        });
        return;
      }
    }

    // 3. Legacy single-passcode fallback
    if (db.adminCredential && verifyPassword(password, db.adminCredential)) {
      const legacyEmail = email || db.settings.primaryEmail || 'admin@valueingredientsltd.ng';
      const { token } = createAdminSessionAndRecord(db, req, {
        adminId: 'legacy-admin',
        name: 'Primary Super Admin',
        email: legacyEmail,
        role: 'super_admin',
        isEnvOwner: false,
      });
      saveDatabase(db);
      res.status(200).json({
        ok: true,
        token,
        user: {
          id: 'legacy-admin',
          name: 'Primary Super Admin',
          email: legacyEmail,
          role: 'super_admin' as AdminRole,
          active: true,
          createdAt: db.adminCredential.updatedAt,
        },
      });
      return;
    }

    res.status(401).json({ ok: false, error: 'Invalid credentials.' });
  });

  app.post('/api/admin/auth/logout', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    markAdminSessionLeft(db, req.adminSession!, req, 'Signed Out');
    revokeSessionId(db, req.adminSession!.sessionId);
    saveDatabase(db);
    res.status(200).json({ ok: true });
  });

  // Track when an admin leaves the /admin page (e.g., navigates back to website or closes tab)
  app.post('/api/admin/audit/leave', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const body = parseJsonOrTextBody(req.body);
    const reason = String(body.reason ?? 'Closed Admin Page').trim().slice(0, 80);
    const db = loadDatabase();
    markAdminSessionLeft(db, req.adminSession!, req, reason);
    saveDatabase(db);
    res.status(200).json({ ok: true });
  });

  // Track admin navigation across tabs inside /admin
  app.post('/api/admin/audit/activity', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const body = parseJsonOrTextBody(req.body);
    const tab = String(body.tab ?? '').trim().slice(0, 60);
    if (tab) {
      const db = loadDatabase();
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'navigation',
        action: 'VIEWED_SECTION',
        resource: `/admin#${tab}`,
        details: `Opened "${tab}" section in Admin Portal.`,
      });
      saveDatabase(db);
    }
    res.status(200).json({ ok: true });
  });

  app.post('/api/admin/auth/change-password', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const session = req.adminSession!;
    if (session.isEnvOwner) {
      res.status(400).json({
        ok: false,
        error:
          'Owner passcode is controlled by the ADMIN_PASSCODE secret. Create a named Super Admin account in Team to manage individual passwords.',
      });
      return;
    }

    const currentPassword = String(req.body?.currentPassword ?? '').trim();
    const newPassword = String(req.body?.newPassword ?? req.body?.newPasscode ?? '').trim();
    if (newPassword.length < 6) {
      res.status(400).json({ ok: false, error: 'New password must be at least 6 characters.' });
      return;
    }

    const db = loadDatabase();
    if (session.adminId === 'legacy-admin' && db.adminCredential) {
      if (currentPassword && !verifyPassword(currentPassword, db.adminCredential)) {
        res.status(401).json({ ok: false, error: 'Current password is incorrect.' });
        return;
      }
      db.adminCredential = hashPassword(newPassword);
      recordAdminAudit(db, session, req, {
        category: 'auth',
        action: 'CHANGED_OWN_PASSWORD',
        resource: session.email,
        details: 'Updated own admin password.',
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, message: 'Password updated.' });
      return;
    }

    const user = db.adminUsers.find((u) => u.id === session.adminId);
    if (!user) {
      res.status(404).json({ ok: false, error: 'Admin account not found.' });
      return;
    }
    if (!currentPassword || !verifyPassword(currentPassword, user.password)) {
      res.status(401).json({ ok: false, error: 'Current password is incorrect.' });
      return;
    }
    user.password = hashPassword(newPassword);
    recordAdminAudit(db, session, req, {
      category: 'auth',
      action: 'CHANGED_OWN_PASSWORD',
      resource: user.email,
      details: `${user.name} updated their own password.`,
    });
    saveDatabase(db);
    res.status(200).json({ ok: true, message: 'Your password has been updated.' });
  });

  // =========================================================================
  // 3. ADMIN USER MANAGEMENT API
  //    - Super Admin: full create/edit/delete of any role
  //    - Manager Admin ('admin'): can create/edit lower-tier staff (no Super Admin, NO DELETE)
  // =========================================================================
  app.get(
    '/api/admin/users',
    requireAdminAuth,
    requireRole(['super_admin', 'admin']),
    (_req, res) => {
      const db = loadDatabase();
      res.status(200).json({
        ok: true,
        users: db.adminUsers.map(toPublicAdminUser),
      });
    }
  );

  app.post(
    '/api/admin/users',
    requireAdminAuth,
    requireRole(['super_admin', 'admin']),
    (req: AuthenticatedRequest, res) => {
      const session = req.adminSession!;
      const db = loadDatabase();
      const name = String(req.body?.name ?? '').trim().slice(0, 100);
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '').trim();
      const roleRaw = String(req.body?.role ?? 'content_editor') as AdminRole;
      const role: AdminRole = VALID_ROLES.includes(roleRaw) ? roleRaw : 'content_editor';

      if (session.role !== 'super_admin' && role === 'super_admin') {
        res.status(403).json({
          ok: false,
          error: 'Only a Super Admin can create another Super Admin.',
        });
        return;
      }

      if (!name || name.length < 2) {
        res.status(400).json({ ok: false, error: 'Full name is required.' });
        return;
      }
      if (!EMAIL_REGEX.test(email)) {
        res.status(400).json({ ok: false, error: 'Please provide a valid email address.' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ ok: false, error: 'Password must be at least 6 characters.' });
        return;
      }
      if (db.adminUsers.some((u) => u.email.toLowerCase() === email)) {
        res.status(409).json({
          ok: false,
          error: 'An admin user with this email already exists.',
        });
        return;
      }

      const newUser: AdminUserRecord = {
        id: makeRef('ADM').toLowerCase(),
        name,
        email,
        role,
        active: true,
        password: hashPassword(password),
        createdAt: new Date().toISOString(),
        createdBy: session.email,
      };

      db.adminUsers.push(newUser);
      recordAdminAudit(db, session, req, {
        category: 'users',
        action: 'CREATED_ADMIN_USER',
        resource: newUser.email,
        details: `Created admin "${newUser.name}" (${newUser.email}) with role "${newUser.role}".`,
      });
      saveDatabase(db);

      res.status(200).json({
        ok: true,
        user: toPublicAdminUser(newUser),
        users: db.adminUsers.map(toPublicAdminUser),
        message: `Admin user ${newUser.name} (${newUser.email}) created.`,
      });
    }
  );

  app.put(
    '/api/admin/users/:id',
    requireAdminAuth,
    requireRole(['super_admin', 'admin']),
    (req: AuthenticatedRequest, res) => {
      const session = req.adminSession!;
      const db = loadDatabase();
      const user = db.adminUsers.find((u) => u.id === req.params.id);
      if (!user) {
        res.status(404).json({ ok: false, error: 'Admin user not found.' });
        return;
      }

      const nextRole = VALID_ROLES.includes(req.body?.role) ? (req.body.role as AdminRole) : user.role;
      const nextActive = typeof req.body?.active === 'boolean' ? req.body.active : user.active;

      if (session.role !== 'super_admin' && (user.role === 'super_admin' || nextRole === 'super_admin')) {
        res.status(403).json({
          ok: false,
          error: 'Only a Super Admin can modify or assign the Super Admin role.',
        });
        return;
      }

      if (user.id === session.adminId && !nextActive) {
        res.status(400).json({ ok: false, error: 'You cannot deactivate your own account.' });
        return;
      }

      const otherActiveSuperAdmins = db.adminUsers.filter(
        (u) => u.id !== user.id && u.active && u.role === 'super_admin'
      ).length;
      const envOwnerActive = Boolean(getEnvAdminPasscode());

      if (
        user.role === 'super_admin' &&
        (nextRole !== 'super_admin' || !nextActive) &&
        otherActiveSuperAdmins === 0 &&
        !envOwnerActive
      ) {
        res.status(400).json({
          ok: false,
          error: 'At least one active Super Admin must remain enabled.',
        });
        return;
      }

      const changes: string[] = [];
      if (typeof req.body?.name === 'string' && req.body.name.trim().length >= 2 && req.body.name.trim() !== user.name) {
        user.name = req.body.name.trim().slice(0, 100);
        changes.push(`name="${user.name}"`);
      }
      if (nextRole !== user.role) {
        changes.push(`role ${user.role} -> ${nextRole}`);
        user.role = nextRole;
      }
      if (nextActive !== user.active) {
        changes.push(nextActive ? 'reactivated' : 'suspended');
        user.active = nextActive;
      }

      if (typeof req.body?.newPassword === 'string' && req.body.newPassword.trim()) {
        if (req.body.newPassword.trim().length < 6) {
          res.status(400).json({ ok: false, error: 'Reset password must be at least 6 characters.' });
          return;
        }
        user.password = hashPassword(req.body.newPassword.trim());
        changes.push('password reset');
      }

      recordAdminAudit(db, session, req, {
        category: 'users',
        action: 'UPDATED_ADMIN_USER',
        resource: user.email,
        details: `Updated admin "${user.name}": ${changes.join(', ') || 'no changes'}.`,
      });
      saveDatabase(db);

      res.status(200).json({
        ok: true,
        user: toPublicAdminUser(user),
        users: db.adminUsers.map(toPublicAdminUser),
      });
    }
  );

  // DELETE ADMIN USER — STRICTLY SUPER ADMIN ONLY
  app.delete(
    '/api/admin/users/:id',
    requireAdminAuth,
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res) => {
      const session = req.adminSession!;
      const db = loadDatabase();
      const target = db.adminUsers.find((u) => u.id === req.params.id);
      if (!target) {
        res.status(404).json({ ok: false, error: 'Admin user not found.' });
        return;
      }
      if (target.id === session.adminId) {
        res.status(400).json({ ok: false, error: 'You cannot delete your own account.' });
        return;
      }
      const otherActiveSuperAdmins = db.adminUsers.filter(
        (u) => u.id !== target.id && u.active && u.role === 'super_admin'
      ).length;
      if (target.role === 'super_admin' && otherActiveSuperAdmins === 0 && !getEnvAdminPasscode()) {
        res.status(400).json({ ok: false, error: 'Cannot delete the last active Super Admin.' });
        return;
      }

      db.adminUsers = db.adminUsers.filter((u) => u.id !== target.id);
      recordAdminAudit(db, session, req, {
        category: 'deletion',
        action: 'DELETED_ADMIN_USER',
        resource: target.email,
        details: `Deleted admin user "${target.name}" (${target.email}, role: ${target.role}).`,
      });
      saveDatabase(db);

      res.status(200).json({
        ok: true,
        users: db.adminUsers.map(toPublicAdminUser),
      });
    }
  );

  // =========================================================================
  // 4. SUPER ADMIN AUDIT TRAIL ENDPOINT
  // =========================================================================
  app.get(
    '/api/admin/audit',
    requireAdminAuth,
    requireRole(['super_admin']),
    (_req, res) => {
      const db = loadDatabase();
      res.status(200).json({
        ok: true,
        auditLogs: db.auditLogs,
        adminSessions: db.adminSessions,
        visitorSessions: db.visitorSessions,
      });
    }
  );

  // =========================================================================
  // 5. PUBLIC CUSTOMER ENDPOINTS (Orders, AI Verification, Contact, Newsletter)
  // =========================================================================
  app.post('/api/contact', (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const subject = String(req.body?.subject ?? '').trim();
    const message = String(req.body?.message ?? '').trim();
    const visitorSessionId = String(req.headers['x-visitor-session'] || req.body?.visitorSessionId || '').trim();

    if (!name || name.length < 2) {
      res.status(400).json({ ok: false, error: 'Please enter your full name.' });
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ ok: false, error: 'Please provide a valid email address.' });
      return;
    }
    if (!subject) {
      res.status(400).json({ ok: false, error: 'Please enter a subject for your message.' });
      return;
    }
    if (!message || message.length < 5) {
      res.status(400).json({ ok: false, error: 'Please include a short comment or message.' });
      return;
    }

    const db = loadDatabase();
    const record: ContactRecord = {
      id: makeRef('VIL-MSG'),
      name: name.slice(0, 120),
      email: email.slice(0, 160),
      subject: subject.slice(0, 200),
      message: message.slice(0, 3000),
      status: 'New',
      submittedAt: new Date().toISOString(),
    };
    db.contacts.unshift(record);
    if (visitorSessionId) {
      attachVisitorActivity(
        db,
        req,
        visitorSessionId,
        '/contact-us',
        `Submitted contact message "${record.subject}" (${record.id})`,
        `${record.name} (${record.email})`
      );
    }
    saveDatabase(db);

    res.status(200).json({
      ok: true,
      referenceId: record.id,
      message: 'Thank you for contacting Value Ingredients LTD. Our team will respond promptly.',
    });
  });

  app.post('/api/order', (req, res) => {
    const firstName = String(req.body?.firstName ?? '').trim();
    const lastName = String(req.body?.lastName ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const phone = String(req.body?.phone ?? '').trim();
    const visitorSessionId = String(req.headers['x-visitor-session'] || req.body?.visitorSessionId || '').trim();

    const db = loadDatabase();

    const rawLineItems = Array.isArray(req.body?.lineItems) ? req.body.lineItems : [];
    const lineItems: OrderLineItem[] = [];
    for (const li of rawLineItems) {
      const prodId = String(li?.productId ?? '').trim();
      const catalogProd = db.products.find((p) => p.id === prodId || p.name === li?.name);
      const qty = Math.max(1, Math.min(9999, Number(li?.quantity) || 1));
      const pkg = String(li?.packagingSize ?? '5 kg').trim().slice(0, 40);
      const unitPrice = catalogProd ? catalogProd.priceNgn : Math.max(0, Number(li?.unitPriceNgn) || 0);
      lineItems.push({
        productId: catalogProd?.id || prodId || 'custom',
        name: String(catalogProd?.name || li?.name || 'Product').slice(0, 120),
        quantity: qty,
        packagingSize: pkg,
        unitPriceNgn: unitPrice,
        subtotalNgn: unitPrice * qty,
      });
    }

    const itemsFromBody = Array.isArray(req.body?.items)
      ? req.body.items.map((x: unknown) => String(x).trim()).filter(Boolean)
      : [];
    const itemNames =
      lineItems.length > 0 ? lineItems.map((l) => `${l.name} (${l.quantity}x ${l.packagingSize})`) : itemsFromBody;

    if (!firstName || !lastName) {
      res.status(400).json({ ok: false, error: 'Please enter both your first and last name.' });
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
      return;
    }
    if (itemNames.length === 0) {
      res.status(400).json({ ok: false, error: 'Please select at least one product or service.' });
      return;
    }

    const calculatedTotal = lineItems.reduce((sum, item) => sum + item.subtotalNgn, 0);
    const totalAmountNgn = calculatedTotal > 0 ? calculatedTotal : Math.max(0, Number(req.body?.totalAmountNgn) || 0);

    const receiptRaw = String(req.body?.paymentReceiptImage ?? '').trim();
    const safeReceipt = receiptRaw && isSafeImageSrc(receiptRaw) ? receiptRaw : undefined;

    const record: OrderRecord = {
      id: makeRef('VIL-ORD'),
      firstName: firstName.slice(0, 80),
      lastName: lastName.slice(0, 80),
      email: email.slice(0, 160),
      phone: phone.slice(0, 40),
      address: {
        line1: String(req.body?.addressLine1 ?? '').trim().slice(0, 200),
        line2: String(req.body?.addressLine2 ?? '').trim().slice(0, 200),
        city: String(req.body?.city ?? '').trim().slice(0, 100),
        state: String(req.body?.state ?? '').trim().slice(0, 100),
        postalCode: String(req.body?.postalCode ?? '').trim().slice(0, 30),
        country: String(req.body?.country ?? 'Nigeria').trim().slice(0, 100),
      },
      items: itemNames,
      lineItems,
      totalAmountNgn,
      quantity: String(req.body?.quantity ?? `${lineItems.reduce((s, l) => s + l.quantity, 0)} packs`)
        .trim()
        .slice(0, 60),
      packagingSize: String(req.body?.packagingSize ?? '5 kg').trim().slice(0, 60),
      bulkOrderDetails: String(req.body?.bulkOrderDetails ?? '').trim().slice(0, 1500),
      orderNotes: String(req.body?.orderNotes ?? '').trim().slice(0, 1500),
      deliveryMethod: String(req.body?.deliveryMethod ?? 'Home Delivery').trim().slice(0, 60),
      paymentMethod: String(req.body?.paymentMethod ?? 'Bank Transfer').trim().slice(0, 60),
      transactionRef: String(req.body?.transactionRef ?? '').trim().slice(0, 100) || undefined,
      paymentStatus: 'Pending Verification',
      paymentReceiptImage: safeReceipt,
      submittedAt: new Date().toISOString(),
    };

    db.orders.unshift(record);
    if (visitorSessionId) {
      attachVisitorActivity(
        db,
        req,
        visitorSessionId,
        '/our-products',
        `Placed Order ${record.id} (₦${record.totalAmountNgn.toLocaleString()})`,
        `${record.firstName} ${record.lastName} (${record.email})`
      );
    }
    saveDatabase(db);

    res.status(200).json({
      ok: true,
      referenceId: record.id,
      order: record,
      message: 'Your product/service order has been recorded.',
    });
  });

  app.get('/api/orders/lookup/:id', (req, res) => {
    const id = String(req.params.id || '').trim().toUpperCase();
    const db = loadDatabase();
    const order = db.orders.find((o) => o.id.toUpperCase() === id);
    if (!order) {
      res.status(404).json({ ok: false, error: 'Order reference not found.' });
      return;
    }
    res.status(200).json({
      ok: true,
      order: {
        id: order.id,
        customer: `${order.firstName} ${order.lastName}`,
        items: order.items,
        totalAmountNgn: order.totalAmountNgn,
        deliveryMethod: order.deliveryMethod,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        aiVerificationResult: order.aiVerificationResult,
        submittedAt: order.submittedAt,
      },
    });
  });

  // Gemini AI Bank Transfer Receipt Verification
  app.post('/api/verify-payment', async (req, res) => {
    const orderId = String(req.body?.orderId ?? '').trim();
    const receiptImageBase64 = String(req.body?.receiptImageBase64 ?? '').trim();
    const transactionRef = String(req.body?.transactionRef ?? '').trim();

    const db = loadDatabase();
    const order = db.orders.find((o) => o.id === orderId);

    if (!order) {
      res.status(404).json({ ok: false, error: 'Order not found.' });
      return;
    }

    if (receiptImageBase64 && isSafeImageSrc(receiptImageBase64)) {
      order.paymentReceiptImage = receiptImageBase64;
    }
    if (transactionRef) {
      order.transactionRef = transactionRef.slice(0, 100);
    }

    const imageSource = receiptImageBase64 || order.paymentReceiptImage || '';
    const expectedBank = db.settings.bankDetails;

    if (!process.env.GEMINI_API_KEY) {
      saveDatabase(db);
      res.status(503).json({
        ok: false,
        error:
          'GEMINI_API_KEY is not configured on the server. Please add GEMINI_API_KEY to your environment variables to enable AI receipt verification.',
      });
      return;
    }

    try {
      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

      if (imageSource.startsWith('data:image/')) {
        const matches = imageSource.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
        if (matches) {
          parts.push({
            inlineData: {
              mimeType: matches[1],
              data: matches[2],
            },
          });
        }
      }

      const prompt = [
        `You are an automated financial payment verification AI for "${db.settings.companyName}".`,
        `Expected Beneficiary Bank Account:`,
        `- Bank Name: ${expectedBank.bankName}`,
        `- Account Name: ${expectedBank.accountName}`,
        `- Account Number: ${expectedBank.accountNumber}`,
        ``,
        `Order Context:`,
        `- Order ID: ${order.id}`,
        `- Customer Name: ${order.firstName} ${order.lastName}`,
        `- Expected Order Amount: ₦${order.totalAmountNgn.toLocaleString()} NGN`,
        `- Items Ordered: ${order.items.join(', ')}`,
        `- Customer-Entered Transaction Reference: ${order.transactionRef || 'None provided'}`,
        ``,
        `Task: Inspect the provided bank transfer receipt image (and/or transaction details).`,
        `1. Determine whether this appears to be a genuine Nigerian or international bank transfer receipt/confirmation.`,
        `2. Extract the beneficiary bank, account number, amount transferred, transaction reference/session ID, and sender name if visible.`,
        `3. Set "verified" to true if the receipt is a clear bank transfer receipt showing a successful/completed transfer (especially matching ${expectedBank.accountNumber} or ${expectedBank.accountName} or a valid transfer proof), otherwise false.`,
        `4. Provide a clear, concise "reason" summarizing what was detected on the receipt.`,
      ].join('\n');

      parts.push({ text: prompt });

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verified: { type: Type.BOOLEAN },
              confidence: { type: Type.NUMBER },
              reason: { type: Type.STRING },
              detectedBank: { type: Type.STRING },
              detectedAccountNumber: { type: Type.STRING },
              detectedAmount: { type: Type.STRING },
              detectedReference: { type: Type.STRING },
              senderName: { type: Type.STRING },
            },
            required: ['verified', 'confidence', 'reason'],
          },
        },
      });

      const jsonStr = (response.text ?? '{}').trim();
      const parsed = JSON.parse(jsonStr);

      order.paymentStatus = parsed.verified ? 'AI Verified' : 'Pending Verification';
      order.aiVerificationResult = {
        verified: Boolean(parsed.verified),
        confidence: Math.min(100, Math.max(0, Math.round(Number(parsed.confidence) || 0))),
        reason: String(parsed.reason || 'Receipt analyzed by Gemini AI.'),
        detectedBank: parsed.detectedBank ? String(parsed.detectedBank) : undefined,
        detectedAccountNumber: parsed.detectedAccountNumber
          ? String(parsed.detectedAccountNumber)
          : undefined,
        detectedAmount: parsed.detectedAmount ? String(parsed.detectedAmount) : undefined,
        detectedReference: parsed.detectedReference ? String(parsed.detectedReference) : undefined,
        senderName: parsed.senderName ? String(parsed.senderName) : undefined,
        verifiedAt: new Date().toISOString(),
      };

      // If called by an authenticated admin, log it to the audit trail
      const authHeader = String(req.headers.authorization || '');
      if (authHeader.startsWith('Bearer ')) {
        const session = verifySessionToken(authHeader.slice(7).trim(), db);
        if (session) {
          recordAdminAudit(db, session, req, {
            category: 'orders',
            action: 'RAN_AI_PAYMENT_VERIFY',
            resource: order.id,
            details: `Ran Gemini AI verification on ${order.id}: ${order.paymentStatus} (${order.aiVerificationResult.confidence}% confidence).`,
          });
        }
      }

      saveDatabase(db);

      res.status(200).json({
        ok: true,
        orderId: order.id,
        paymentStatus: order.paymentStatus,
        aiVerificationResult: order.aiVerificationResult,
      });
    } catch (err: unknown) {
      saveDatabase(db);
      const errMsg = err instanceof Error ? err.message : 'Gemini AI verification failed.';
      console.error('Gemini AI payment verification error:', errMsg);
      res.status(502).json({
        ok: false,
        error: `AI Verification could not complete: ${errMsg}`,
      });
    }
  });

  app.post('/api/subscribe', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const source = String(req.body?.source ?? 'website').trim();
    const visitorSessionId = String(req.headers['x-visitor-session'] || req.body?.visitorSessionId || '').trim();

    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
      return;
    }

    const db = loadDatabase();
    const existing = db.subscribers.find((s) => s.email === email);
    if (existing) {
      res.status(200).json({
        ok: true,
        alreadySubscribed: true,
        message: 'You are already subscribed to Value Ingredients LTD special offers and updates!',
      });
      return;
    }

    const record: SubscriberRecord = {
      id: makeRef('VIL-SUB'),
      email: email.slice(0, 160),
      source: source.slice(0, 60),
      subscribedAt: new Date().toISOString(),
    };
    db.subscribers.unshift(record);
    if (visitorSessionId) {
      attachVisitorActivity(
        db,
        req,
        visitorSessionId,
        '/',
        `Subscribed to newsletter (${record.email})`,
        record.email
      );
    }
    saveDatabase(db);

    res.status(200).json({
      ok: true,
      referenceId: record.id,
      message:
        'Thank you for subscribing! Watch your inbox for exclusive offers, recipes, and new products.',
    });
  });

  // =========================================================================
  // 6. PROTECTED ADMIN FULL-CMS & PAYMENT MANAGEMENT ENDPOINTS
  //    CRITICAL RBAC: ONLY 'super_admin' CAN DELETE ANY RECORD!
  // =========================================================================
  app.get('/api/admin/data', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const session = req.adminSession!;
    const canSeeUsers = session.role === 'super_admin' || session.role === 'admin';
    const isSuperAdmin = session.role === 'super_admin';

    res.status(200).json({
      ok: true,
      currentUser: {
        id: session.adminId,
        name: session.name,
        email: session.email,
        role: session.role,
        isEnvOwner: session.isEnvOwner,
      },
      adminUsers: canSeeUsers ? db.adminUsers.map(toPublicAdminUser) : [],
      auditLogs: isSuperAdmin ? db.auditLogs : [],
      adminSessions: isSuperAdmin ? db.adminSessions : [],
      visitorSessions: isSuperAdmin ? db.visitorSessions : [],
      settings: db.settings,
      products: db.products,
      services: db.services,
      testimonials: db.testimonials,
      gallery: db.gallery,
      pages: db.pages,
      posts: db.posts,
      media: db.media,
      orders: db.orders,
      contacts: db.contacts,
      subscribers: db.subscribers,
    });
  });

  app.post(
    '/api/admin/upload',
    requireAdminAuth,
    requireRole(['super_admin', 'admin', 'content_editor']),
    (req: AuthenticatedRequest, res) => {
      const dataUrl = String(req.body?.dataUrl ?? '').trim();
      const originalName = String(req.body?.name ?? 'Uploaded Image').trim().slice(0, 120);
      const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i);
      if (!match) {
        res.status(400).json({ ok: false, error: 'Invalid image format. Use PNG, JPG, or WEBP.' });
        return;
      }
      const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length > 3 * 1024 * 1024) {
        res.status(400).json({
          ok: false,
          error: 'Image exceeds 3MB upload limit. Please use a smaller or compressed image.',
        });
        return;
      }

      const fileName = `cms_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
      let url: string;
      if (IS_SERVERLESS) {
        // Return validated data URL directly in serverless mode so images resolve across cold instances
        url = dataUrl;
      } else {
        const targetPath = path.resolve(UPLOADS_DIR, fileName);
        if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
          res.status(400).json({ ok: false, error: 'Invalid upload filename.' });
          return;
        }
        fs.writeFileSync(targetPath, buf);
        url = `/uploads/${fileName}`;
      }

      const db = loadDatabase();
      const mediaItem: CmsMediaItem = {
        id: makeRef('MED').toLowerCase(),
        url,
        name: originalName || fileName,
        uploadedAt: new Date().toISOString(),
        uploadedBy: req.adminSession?.email,
      };
      db.media.unshift(mediaItem);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'content',
        action: 'UPLOADED_MEDIA',
        resource: IS_SERVERLESS ? `media:${mediaItem.id}` : url,
        details: `Uploaded image "${mediaItem.name}" to Media Library.`,
      });
      saveDatabase(db);

      res.status(200).json({ ok: true, url, mediaItem, media: db.media });
    }
  );

  // DELETE MEDIA — STRICTLY SUPER ADMIN ONLY
  app.delete(
    '/api/admin/media/:id',
    requireAdminAuth,
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const item = db.media.find((m) => m.id === req.params.id);
      if (item && item.url.startsWith('/uploads/')) {
        const fileName = path.basename(item.url);
        const targetPath = path.resolve(UPLOADS_DIR, fileName);
        if (targetPath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(targetPath)) {
          try {
            fs.unlinkSync(targetPath);
          } catch {
            // Ignore unlink error
          }
        }
      }
      db.media = db.media.filter((m) => m.id !== req.params.id);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'deletion',
        action: 'DELETED_MEDIA',
        resource: item?.name || req.params.id,
        details: `Deleted media asset "${item?.name || req.params.id}".`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, media: db.media });
    }
  );

  // --- CUSTOM CMS PAGES CRUD ---
  app.post(
    '/api/admin/pages',
    requireAdminAuth,
    requireRole(['super_admin', 'admin', 'content_editor']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const b = req.body || {};
      const title = String(b.title ?? '').trim().slice(0, 140);
      if (!title) {
        res.status(400).json({ ok: false, error: 'Page title is required.' });
        return;
      }
      const slug = slugify(String(b.slug || title));
      if (!slug || RESERVED_SLUGS.has(slug)) {
        res.status(400).json({
          ok: false,
          error: 'Please enter a valid, non-reserved URL slug (letters, numbers, hyphens).',
        });
        return;
      }
      if (db.pages.some((p) => p.slug === slug)) {
        res.status(409).json({ ok: false, error: `A page with URL "/${slug}" already exists.` });
        return;
      }

      const rawSections = Array.isArray(b.sections) ? b.sections : [];
      const sections: CmsPageSection[] = rawSections
        .map((s: Record<string, unknown>, idx: number) => ({
          id: String(s?.id || `sec-${idx + 1}`),
          heading: String(s?.heading ?? '').trim().slice(0, 180),
          body: String(s?.body ?? '').trim().slice(0, 6000),
          image:
            typeof s?.image === 'string' && isSafeImageSrc(s.image) ? s.image.trim() : undefined,
        }))
        .filter((s: CmsPageSection) => s.heading || s.body);

      const heroImage = String(b.heroImage ?? '/src/assets/vil/1002421827-1024x682.jpg').trim();
      const ctaLink = typeof b.ctaLink === 'string' && isSafeLink(b.ctaLink) ? b.ctaLink.trim() : undefined;

      const page: CmsCustomPage = {
        id: makeRef('PG').toLowerCase(),
        title,
        slug,
        metaDescription: String(b.metaDescription ?? '').trim().slice(0, 300),
        heroSubtitle: String(b.heroSubtitle ?? '').trim().slice(0, 600),
        heroImage: isSafeImageSrc(heroImage) ? heroImage : '/src/assets/vil/1002421827-1024x682.jpg',
        sections,
        ctaLabel: String(b.ctaLabel ?? '').trim().slice(0, 80) || undefined,
        ctaLink,
        showInHeader: Boolean(b.showInHeader),
        showInFooter: b.showInFooter !== false,
        status: b.status === 'draft' ? 'draft' : 'published',
        updatedAt: new Date().toISOString(),
      };

      db.pages.unshift(page);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'content',
        action: 'CREATED_PAGE',
        resource: `/${page.slug}`,
        details: `Created website page "${page.title}" (/${page.slug}, status: ${page.status}).`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, page, pages: db.pages });
    }
  );

  app.put(
    '/api/admin/pages/:id',
    requireAdminAuth,
    requireRole(['super_admin', 'admin', 'content_editor']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const idx = db.pages.findIndex((p) => p.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'Page not found.' });
        return;
      }
      const cur = db.pages[idx];
      const b = req.body || {};
      const title = typeof b.title === 'string' && b.title.trim() ? b.title.trim().slice(0, 140) : cur.title;
      const slug = typeof b.slug === 'string' && b.slug.trim() ? slugify(b.slug) : cur.slug;
      if (!slug || RESERVED_SLUGS.has(slug)) {
        res.status(400).json({ ok: false, error: 'Invalid or reserved page slug.' });
        return;
      }
      if (db.pages.some((p) => p.id !== cur.id && p.slug === slug)) {
        res.status(409).json({ ok: false, error: `Another page already uses "/${slug}".` });
        return;
      }

      const rawSections = Array.isArray(b.sections) ? b.sections : cur.sections;
      const sections: CmsPageSection[] = rawSections
        .map((s: Record<string, unknown>, sIdx: number) => ({
          id: String(s?.id || `sec-${sIdx + 1}`),
          heading: String(s?.heading ?? '').trim().slice(0, 180),
          body: String(s?.body ?? '').trim().slice(0, 6000),
          image:
            typeof s?.image === 'string' && isSafeImageSrc(s.image) ? s.image.trim() : undefined,
        }))
        .filter((s: CmsPageSection) => s.heading || s.body);

      const heroImage = typeof b.heroImage === 'string' ? b.heroImage.trim() : cur.heroImage;
      const ctaLink =
        typeof b.ctaLink === 'string'
          ? isSafeLink(b.ctaLink)
            ? b.ctaLink.trim()
            : undefined
          : cur.ctaLink;

      db.pages[idx] = {
        ...cur,
        title,
        slug,
        metaDescription:
          typeof b.metaDescription === 'string'
            ? b.metaDescription.trim().slice(0, 300)
            : cur.metaDescription,
        heroSubtitle:
          typeof b.heroSubtitle === 'string'
            ? b.heroSubtitle.trim().slice(0, 600)
            : cur.heroSubtitle,
        heroImage: isSafeImageSrc(heroImage) ? heroImage : cur.heroImage,
        sections,
        ctaLabel:
          typeof b.ctaLabel === 'string'
            ? b.ctaLabel.trim().slice(0, 80) || undefined
            : cur.ctaLabel,
        ctaLink,
        showInHeader: typeof b.showInHeader === 'boolean' ? b.showInHeader : cur.showInHeader,
        showInFooter: typeof b.showInFooter === 'boolean' ? b.showInFooter : cur.showInFooter,
        status: b.status === 'draft' || b.status === 'published' ? b.status : cur.status,
        updatedAt: new Date().toISOString(),
      };

      recordAdminAudit(db, req.adminSession!, req, {
        category: 'content',
        action: 'UPDATED_PAGE',
        resource: `/${db.pages[idx].slug}`,
        details: `Updated website page "${db.pages[idx].title}" (status: ${db.pages[idx].status}).`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, page: db.pages[idx], pages: db.pages });
    }
  );

  // DELETE PAGE — STRICTLY SUPER ADMIN ONLY
  app.delete(
    '/api/admin/pages/:id',
    requireAdminAuth,
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const target = db.pages.find((p) => p.id === req.params.id);
      db.pages = db.pages.filter((p) => p.id !== req.params.id);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'deletion',
        action: 'DELETED_PAGE',
        resource: target ? `/${target.slug}` : req.params.id,
        details: `Deleted custom page "${target?.title || req.params.id}".`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, pages: db.pages });
    }
  );

  // --- BLOG / NEWS POSTS CRUD ---
  app.post(
    '/api/admin/posts',
    requireAdminAuth,
    requireRole(['super_admin', 'admin', 'content_editor']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const b = req.body || {};
      const title = String(b.title ?? '').trim().slice(0, 180);
      const content = String(b.content ?? '').trim().slice(0, 15000);
      if (!title || !content) {
        res.status(400).json({ ok: false, error: 'Article title and content are required.' });
        return;
      }
      const slug = slugify(String(b.slug || title));
      if (!slug) {
        res.status(400).json({ ok: false, error: 'Valid article slug is required.' });
        return;
      }
      if (db.posts.some((p) => p.slug === slug)) {
        res.status(409).json({ ok: false, error: `An article with slug "${slug}" already exists.` });
        return;
      }

      const coverImage = String(b.coverImage ?? '/src/assets/vil/IMG-20250303-WA0021-1024x683.jpg').trim();
      const validCats = ['News', 'Recipes', 'Agribusiness', 'Company Updates'];
      const post: CmsBlogPost = {
        id: makeRef('POST').toLowerCase(),
        title,
        slug,
        category: validCats.includes(b.category) ? b.category : 'News',
        excerpt: String(b.excerpt ?? '').trim().slice(0, 400) || content.slice(0, 180),
        content,
        coverImage: isSafeImageSrc(coverImage)
          ? coverImage
          : '/src/assets/vil/IMG-20250303-WA0021-1024x683.jpg',
        author: String(b.author || req.adminSession?.name || 'Value Ingredients Editorial')
          .trim()
          .slice(0, 100),
        status: b.status === 'draft' ? 'draft' : 'published',
        publishedAt: new Date().toISOString(),
      };

      db.posts.unshift(post);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'content',
        action: 'CREATED_BLOG_POST',
        resource: `/blog/${post.slug}`,
        details: `Published blog post "${post.title}" (${post.category}).`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, post, posts: db.posts });
    }
  );

  app.put(
    '/api/admin/posts/:id',
    requireAdminAuth,
    requireRole(['super_admin', 'admin', 'content_editor']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const idx = db.posts.findIndex((p) => p.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'Article not found.' });
        return;
      }
      const cur = db.posts[idx];
      const b = req.body || {};
      const slug = typeof b.slug === 'string' && b.slug.trim() ? slugify(b.slug) : cur.slug;
      if (db.posts.some((p) => p.id !== cur.id && p.slug === slug)) {
        res.status(409).json({ ok: false, error: `Another article already uses slug "${slug}".` });
        return;
      }
      const coverImage = typeof b.coverImage === 'string' ? b.coverImage.trim() : cur.coverImage;
      const validCats = ['News', 'Recipes', 'Agribusiness', 'Company Updates'];

      db.posts[idx] = {
        ...cur,
        title: typeof b.title === 'string' && b.title.trim() ? b.title.trim().slice(0, 180) : cur.title,
        slug,
        category: validCats.includes(b.category) ? b.category : cur.category,
        excerpt: typeof b.excerpt === 'string' ? b.excerpt.trim().slice(0, 400) : cur.excerpt,
        content: typeof b.content === 'string' ? b.content.trim().slice(0, 15000) : cur.content,
        coverImage: isSafeImageSrc(coverImage) ? coverImage : cur.coverImage,
        author: typeof b.author === 'string' && b.author.trim() ? b.author.trim().slice(0, 100) : cur.author,
        status: b.status === 'draft' || b.status === 'published' ? b.status : cur.status,
      };
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'content',
        action: 'UPDATED_BLOG_POST',
        resource: `/blog/${db.posts[idx].slug}`,
        details: `Updated blog post "${db.posts[idx].title}".`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, post: db.posts[idx], posts: db.posts });
    }
  );

  // DELETE POST — STRICTLY SUPER ADMIN ONLY
  app.delete(
    '/api/admin/posts/:id',
    requireAdminAuth,
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const target = db.posts.find((p) => p.id === req.params.id);
      db.posts = db.posts.filter((p) => p.id !== req.params.id);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'deletion',
        action: 'DELETED_BLOG_POST',
        resource: target ? `/blog/${target.slug}` : req.params.id,
        details: `Deleted blog post "${target?.title || req.params.id}".`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, posts: db.posts });
    }
  );

  // Update global site settings
  app.put(
    '/api/admin/settings',
    requireAdminAuth,
    requireRole(['super_admin', 'admin', 'content_editor']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const incoming = req.body?.settings;
      if (!incoming || typeof incoming !== 'object') {
        res.status(400).json({ ok: false, error: 'Invalid settings payload.' });
        return;
      }

      const str = (val: unknown, fallback: string, max = 2000) =>
        typeof val === 'string' ? val.trim().slice(0, max) : fallback;

      db.settings = {
        ...db.settings,
        companyName: str(incoming.companyName, db.settings.companyName, 140),
        tagline: str(incoming.tagline, db.settings.tagline, 140),
        logoUrl:
          typeof incoming.logoUrl === 'string' && isSafeImageSrc(incoming.logoUrl)
            ? incoming.logoUrl.trim()
            : db.settings.logoUrl,
        footerCopyright: str(incoming.footerCopyright, db.settings.footerCopyright, 200),
        showBlogInNav:
          typeof incoming.showBlogInNav === 'boolean'
            ? incoming.showBlogInNav
            : db.settings.showBlogInNav,
        heroKicker: str(incoming.heroKicker, db.settings.heroKicker, 100),
        heroTitle: str(incoming.heroTitle, db.settings.heroTitle, 180),
        heroSubtitle: str(incoming.heroSubtitle, db.settings.heroSubtitle, 2000),
        heroBgImage:
          typeof incoming.heroBgImage === 'string' && isSafeImageSrc(incoming.heroBgImage)
            ? incoming.heroBgImage.trim()
            : db.settings.heroBgImage,
        storyKicker: str(incoming.storyKicker, db.settings.storyKicker, 100),
        storyHeading: str(incoming.storyHeading, db.settings.storyHeading, 300),
        storyParagraph1: str(incoming.storyParagraph1, db.settings.storyParagraph1, 2500),
        storyParagraph2: str(incoming.storyParagraph2, db.settings.storyParagraph2, 2500),
        storyImage:
          typeof incoming.storyImage === 'string' && isSafeImageSrc(incoming.storyImage)
            ? incoming.storyImage.trim()
            : db.settings.storyImage,
        aboutIntro: str(incoming.aboutIntro, db.settings.aboutIntro, 2500),
        aboutGoalHeading: str(incoming.aboutGoalHeading, db.settings.aboutGoalHeading, 500),
        aboutGoalBody1: str(incoming.aboutGoalBody1, db.settings.aboutGoalBody1, 2500),
        aboutGoalBody2: str(incoming.aboutGoalBody2, db.settings.aboutGoalBody2, 2500),
        ceoName: str(incoming.ceoName, db.settings.ceoName, 140),
        ceoTitle: str(incoming.ceoTitle, db.settings.ceoTitle, 140),
        ceoBio1: str(incoming.ceoBio1, db.settings.ceoBio1, 2500),
        ceoBio2: str(incoming.ceoBio2, db.settings.ceoBio2, 2500),
        subscribeTitle: str(incoming.subscribeTitle, db.settings.subscribeTitle, 180),
        subscribeDescription: str(incoming.subscribeDescription, db.settings.subscribeDescription, 1000),
        factoryAddress: str(incoming.factoryAddress, db.settings.factoryAddress, 300),
        lagosAddress: str(incoming.lagosAddress, db.settings.lagosAddress, 300),
        ukAddress: str(incoming.ukAddress, db.settings.ukAddress, 300),
        nigeriaPhones: Array.isArray(incoming.nigeriaPhones)
          ? incoming.nigeriaPhones.map((p: unknown) => String(p).trim()).filter(Boolean)
          : db.settings.nigeriaPhones,
        ukPhone: str(incoming.ukPhone, db.settings.ukPhone, 60),
        primaryEmail: str(incoming.primaryEmail, db.settings.primaryEmail, 140),
        allEmails: Array.isArray(incoming.allEmails)
          ? incoming.allEmails.map((e: unknown) => String(e).trim()).filter(Boolean)
          : db.settings.allEmails,
        socialLinks: {
          facebook: str(incoming.socialLinks?.facebook, db.settings.socialLinks.facebook, 300),
          instagram: str(incoming.socialLinks?.instagram, db.settings.socialLinks.instagram, 300),
          tiktok: str(incoming.socialLinks?.tiktok, db.settings.socialLinks.tiktok, 300),
          x: str(incoming.socialLinks?.x, db.settings.socialLinks.x, 300),
          whatsapp: str(incoming.socialLinks?.whatsapp, db.settings.socialLinks.whatsapp, 300),
          farmVideo: str(incoming.socialLinks?.farmVideo, db.settings.socialLinks.farmVideo, 300),
        },
        bankDetails: {
          bankName: str(incoming.bankDetails?.bankName, db.settings.bankDetails.bankName, 120),
          accountName: str(incoming.bankDetails?.accountName, db.settings.bankDetails.accountName, 160),
          accountNumber: str(
            incoming.bankDetails?.accountNumber,
            db.settings.bankDetails.accountNumber,
            40
          ),
          instructions: str(
            incoming.bankDetails?.instructions,
            db.settings.bankDetails.instructions,
            600
          ),
        },
      };

      recordAdminAudit(db, req.adminSession!, req, {
        category: 'content',
        action: 'UPDATED_SITE_SETTINGS',
        resource: 'site-settings',
        details: `Updated global site settings, branding, offices, and bank details (${db.settings.bankDetails.bankName} ${db.settings.bankDetails.accountNumber}).`,
      });
      saveDatabase(db);
      res.status(200).json({
        ok: true,
        settings: db.settings,
        message: 'Site content and settings saved.',
      });
    }
  );

  // --- PRODUCTS CRUD ---
  app.post(
    '/api/admin/products',
    requireAdminAuth,
    requireRole(['super_admin', 'admin', 'content_editor']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const b = req.body || {};
      const name = String(b.name ?? '').trim();
      if (!name) {
        res.status(400).json({ ok: false, error: 'Product name is required.' });
        return;
      }
      const img = String(b.image ?? '/src/assets/vil/Untitled-design-3.png').trim();
      const product: CmsProduct = {
        id: makeRef('PROD').toLowerCase(),
        name: name.slice(0, 120),
        shortTitle: String(b.shortTitle || `VIL Royal Value ${name}`).trim().slice(0, 140),
        category: ['Grains & Flours', 'Swallow Staples', 'Snacks & Pap', 'Agribusiness Service'].includes(
          b.category
        )
          ? b.category
          : 'Grains & Flours',
        description: String(b.description ?? '').trim().slice(0, 1500),
        priceNgn: Math.max(0, Number(b.priceNgn) || 0),
        unitLabel: String(b.unitLabel || 'per 5 kg pack').trim().slice(0, 60),
        packagingSizes:
          Array.isArray(b.packagingSizes) && b.packagingSizes.length > 0
            ? b.packagingSizes.map((s: unknown) => String(s).trim()).filter(Boolean)
            : ['1 kg', '5 kg', '10 kg', 'Bulk order'],
        image: isSafeImageSrc(img) ? img : '/src/assets/vil/Untitled-design-3.png',
        featuredOnHome: Boolean(b.featuredOnHome),
        highlighted: Boolean(b.highlighted),
        inStock: b.inStock !== false,
      };
      db.products.push(product);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'content',
        action: 'CREATED_PRODUCT',
        resource: product.id,
        details: `Created product "${product.name}" priced at ₦${product.priceNgn.toLocaleString()}.`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, product, products: db.products });
    }
  );

  app.put(
    '/api/admin/products/:id',
    requireAdminAuth,
    requireRole(['super_admin', 'admin', 'content_editor']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const idx = db.products.findIndex((p) => p.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'Product not found.' });
        return;
      }
      const cur = db.products[idx];
      const b = req.body || {};
      const img = typeof b.image === 'string' ? b.image.trim() : cur.image;
      db.products[idx] = {
        ...cur,
        name: typeof b.name === 'string' && b.name.trim() ? b.name.trim().slice(0, 120) : cur.name,
        shortTitle:
          typeof b.shortTitle === 'string' && b.shortTitle.trim()
            ? b.shortTitle.trim().slice(0, 140)
            : cur.shortTitle,
        category: ['Grains & Flours', 'Swallow Staples', 'Snacks & Pap', 'Agribusiness Service'].includes(
          b.category
        )
          ? b.category
          : cur.category,
        description:
          typeof b.description === 'string' ? b.description.trim().slice(0, 1500) : cur.description,
        priceNgn: b.priceNgn !== undefined ? Math.max(0, Number(b.priceNgn) || 0) : cur.priceNgn,
        unitLabel:
          typeof b.unitLabel === 'string' ? b.unitLabel.trim().slice(0, 60) : cur.unitLabel,
        packagingSizes:
          Array.isArray(b.packagingSizes) && b.packagingSizes.length > 0
            ? b.packagingSizes.map((s: unknown) => String(s).trim()).filter(Boolean)
            : cur.packagingSizes,
        image: isSafeImageSrc(img) ? img : cur.image,
        featuredOnHome:
          typeof b.featuredOnHome === 'boolean' ? b.featuredOnHome : cur.featuredOnHome,
        highlighted: typeof b.highlighted === 'boolean' ? b.highlighted : cur.highlighted,
        inStock: typeof b.inStock === 'boolean' ? b.inStock : cur.inStock,
      };
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'content',
        action: 'UPDATED_PRODUCT',
        resource: db.products[idx].id,
        details: `Updated product "${db.products[idx].name}" (₦${db.products[idx].priceNgn.toLocaleString()}).`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, product: db.products[idx], products: db.products });
    }
  );

  // DELETE PRODUCT — STRICTLY SUPER ADMIN ONLY
  app.delete(
    '/api/admin/products/:id',
    requireAdminAuth,
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const target = db.products.find((p) => p.id === req.params.id);
      db.products = db.products.filter((p) => p.id !== req.params.id);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'deletion',
        action: 'DELETED_PRODUCT',
        resource: req.params.id,
        details: `Deleted product "${target?.name || req.params.id}".`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, products: db.products });
    }
  );

  // --- SERVICES CRUD ---
  app.post(
    '/api/admin/services',
    requireAdminAuth,
    requireRole(['super_admin', 'admin', 'content_editor']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const b = req.body || {};
      const title = String(b.title ?? '').trim();
      if (!title) {
        res.status(400).json({ ok: false, error: 'Service title is required.' });
        return;
      }
      const img = String(b.image ?? '/src/assets/vil/1002421829-1024x682.jpg').trim();
      const svc: CmsService = {
        id: makeRef('SVC').toLowerCase(),
        title: title.slice(0, 120),
        description: String(b.description ?? '').trim().slice(0, 1500),
        bullets: Array.isArray(b.bullets)
          ? b.bullets.map((x: unknown) => String(x).trim()).filter(Boolean)
          : [],
        image: isSafeImageSrc(img) ? img : '/src/assets/vil/1002421829-1024x682.jpg',
      };
      db.services.push(svc);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'content',
        action: 'CREATED_SERVICE',
        resource: svc.id,
        details: `Created service "${svc.title}".`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, services: db.services });
    }
  );

  app.put(
    '/api/admin/services/:id',
    requireAdminAuth,
    requireRole(['super_admin', 'admin', 'content_editor']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const idx = db.services.findIndex((s) => s.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'Service not found.' });
        return;
      }
      const cur = db.services[idx];
      const b = req.body || {};
      const img = typeof b.image === 'string' ? b.image.trim() : cur.image;
      db.services[idx] = {
        ...cur,
        title: typeof b.title === 'string' && b.title.trim() ? b.title.trim().slice(0, 120) : cur.title,
        description:
          typeof b.description === 'string' ? b.description.trim().slice(0, 1500) : cur.description,
        bullets: Array.isArray(b.bullets)
          ? b.bullets.map((x: unknown) => String(x).trim()).filter(Boolean)
          : cur.bullets,
        image: isSafeImageSrc(img) ? img : cur.image,
      };
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'content',
        action: 'UPDATED_SERVICE',
        resource: db.services[idx].id,
        details: `Updated service "${db.services[idx].title}".`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, services: db.services });
    }
  );

  // DELETE SERVICE — STRICTLY SUPER ADMIN ONLY
  app.delete(
    '/api/admin/services/:id',
    requireAdminAuth,
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const target = db.services.find((s) => s.id === req.params.id);
      db.services = db.services.filter((s) => s.id !== req.params.id);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'deletion',
        action: 'DELETED_SERVICE',
        resource: req.params.id,
        details: `Deleted service "${target?.title || req.params.id}".`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, services: db.services });
    }
  );

  // --- GALLERY CRUD ---
  app.post(
    '/api/admin/gallery',
    requireAdminAuth,
    requireRole(['super_admin', 'admin', 'content_editor']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const b = req.body || {};
      const src = String(b.src ?? '').trim();
      const caption = String(b.caption ?? '').trim();
      if (!src || !isSafeImageSrc(src)) {
        res.status(400).json({ ok: false, error: 'Valid image URL or uploaded image is required.' });
        return;
      }
      const item: CmsGalleryItem = {
        id: makeRef('GAL').toLowerCase(),
        src,
        caption: caption.slice(0, 200) || 'Value Ingredients LTD',
        category: ['Products', 'Operations', 'Farm & Field'].includes(b.category)
          ? b.category
          : 'Products',
      };
      db.gallery.unshift(item);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'content',
        action: 'ADDED_GALLERY_PHOTO',
        resource: item.id,
        details: `Added gallery photo "${item.caption}" (${item.category}).`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, gallery: db.gallery });
    }
  );

  // DELETE GALLERY — STRICTLY SUPER ADMIN ONLY
  app.delete(
    '/api/admin/gallery/:id',
    requireAdminAuth,
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const target = db.gallery.find((g) => g.id === req.params.id);
      db.gallery = db.gallery.filter((g) => g.id !== req.params.id);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'deletion',
        action: 'DELETED_GALLERY_PHOTO',
        resource: req.params.id,
        details: `Deleted gallery photo "${target?.caption || req.params.id}".`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, gallery: db.gallery });
    }
  );

  // --- TESTIMONIALS CRUD ---
  app.post(
    '/api/admin/testimonials',
    requireAdminAuth,
    requireRole(['super_admin', 'admin', 'content_editor']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const b = req.body || {};
      const quote = String(b.quote ?? '').trim();
      const author = String(b.author ?? '').trim();
      if (!quote || !author) {
        res.status(400).json({ ok: false, error: 'Quote and author name are required.' });
        return;
      }
      const item: CmsTestimonial = {
        id: makeRef('TEST').toLowerCase(),
        quote: quote.slice(0, 1000),
        author: author.slice(0, 120),
        role: String(b.role || 'Verified Royal Value Foods Customer').trim().slice(0, 120),
        featuredOnHome: b.featuredOnHome !== false,
      };
      db.testimonials.push(item);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'content',
        action: 'ADDED_TESTIMONIAL',
        resource: item.id,
        details: `Added testimonial from "${item.author}".`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, testimonials: db.testimonials });
    }
  );

  // DELETE TESTIMONIAL — STRICTLY SUPER ADMIN ONLY
  app.delete(
    '/api/admin/testimonials/:id',
    requireAdminAuth,
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const target = db.testimonials.find((t) => t.id === req.params.id);
      db.testimonials = db.testimonials.filter((t) => t.id !== req.params.id);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'deletion',
        action: 'DELETED_TESTIMONIAL',
        resource: req.params.id,
        details: `Deleted testimonial from "${target?.author || req.params.id}".`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, testimonials: db.testimonials });
    }
  );

  // --- ORDERS & PAYMENT RECORDS MANAGEMENT ---
  app.post(
    '/api/admin/orders/:id/status',
    requireAdminAuth,
    requireRole(['super_admin', 'admin', 'finance_manager']),
    (req: AuthenticatedRequest, res) => {
      const { id } = req.params;
      const status = String(req.body?.status ?? '') as PaymentStatus;
      const adminNote = req.body?.adminNote;
      const db = loadDatabase();
      const order = db.orders.find((o) => o.id === id);
      if (!order) {
        res.status(404).json({ ok: false, error: 'Order not found.' });
        return;
      }
      const prevStatus = order.paymentStatus;
      if (['Pending Verification', 'AI Verified', 'Confirmed', 'Rejected'].includes(status)) {
        order.paymentStatus = status;
      }
      if (typeof adminNote === 'string') {
        order.adminNote = adminNote.trim().slice(0, 500);
      }
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'orders',
        action: 'UPDATED_ORDER_PAYMENT',
        resource: order.id,
        details: `Updated order ${order.id} (${order.firstName} ${order.lastName}) from "${prevStatus}" to "${order.paymentStatus}".`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, order, orders: db.orders });
    }
  );

  // DELETE ORDER — STRICTLY SUPER ADMIN ONLY
  app.delete(
    '/api/admin/orders/:id',
    requireAdminAuth,
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const target = db.orders.find((o) => o.id === req.params.id);
      db.orders = db.orders.filter((o) => o.id !== req.params.id);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'deletion',
        action: 'DELETED_ORDER',
        resource: req.params.id,
        details: `Deleted order ${req.params.id} (${target ? `${target.firstName} ${target.lastName}, ₦${target.totalAmountNgn.toLocaleString()}` : 'record'}).`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, orders: db.orders });
    }
  );

  // --- CONTACTS & SUBSCRIBERS MANAGEMENT ---
  app.post('/api/admin/contacts/:id/status', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const contact = db.contacts.find((c) => c.id === req.params.id);
    if (!contact) {
      res.status(404).json({ ok: false, error: 'Contact message not found.' });
      return;
    }
    const status = String(req.body?.status ?? '');
    if (['New', 'Replied', 'Archived'].includes(status)) {
      contact.status = status as ContactRecord['status'];
    }
    recordAdminAudit(db, req.adminSession!, req, {
      category: 'content',
      action: 'UPDATED_CONTACT_STATUS',
      resource: contact.id,
      details: `Marked contact message from ${contact.name} as "${contact.status}".`,
    });
    saveDatabase(db);
    res.status(200).json({ ok: true, contacts: db.contacts });
  });

  // DELETE CONTACT — STRICTLY SUPER ADMIN ONLY
  app.delete(
    '/api/admin/contacts/:id',
    requireAdminAuth,
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const target = db.contacts.find((c) => c.id === req.params.id);
      db.contacts = db.contacts.filter((c) => c.id !== req.params.id);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'deletion',
        action: 'DELETED_CONTACT',
        resource: req.params.id,
        details: `Deleted contact message from "${target?.name || req.params.id}".`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, contacts: db.contacts });
    }
  );

  // DELETE SUBSCRIBER — STRICTLY SUPER ADMIN ONLY
  app.delete(
    '/api/admin/subscribers/:id',
    requireAdminAuth,
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res) => {
      const db = loadDatabase();
      const target = db.subscribers.find((s) => s.id === req.params.id);
      db.subscribers = db.subscribers.filter((s) => s.id !== req.params.id);
      recordAdminAudit(db, req.adminSession!, req, {
        category: 'deletion',
        action: 'DELETED_SUBSCRIBER',
        resource: req.params.id,
        details: `Deleted subscriber "${target?.email || req.params.id}".`,
      });
      saveDatabase(db);
      res.status(200).json({ ok: true, subscribers: db.subscribers });
    }
  );

  // Return JSON 404 for unknown API routes instead of SPA HTML
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ ok: false, error: 'API endpoint not found.' });
  });

  return app;
}

export function attachErrorHandler(app: Express): void {
  // Global Express error handler (malformed JSON, payload limit, unexpected errors)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const e = err as { status?: number; type?: string; message?: string };
    if (e?.type === 'entity.too.large' || e?.status === 413) {
      res.status(413).json({ ok: false, error: 'Request payload is too large.' });
      return;
    }
    if (e?.status === 400 || err instanceof SyntaxError) {
      res.status(400).json({ ok: false, error: 'Invalid JSON request body.' });
      return;
    }
    console.error('Unhandled server error:', err);
    res.status(500).json({ ok: false, error: 'Internal server error.' });
  });
}
