import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Globe,
  LogIn,
  LogOut,
  Monitor,
  RefreshCw,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  AdminRole,
  AdminSessionRecord,
  AuditActionCategory,
  AuditLogEntry,
  VisitorSessionRecord,
} from '../../types/cms';

interface AuditLogTabProps {
  auditLogs: AuditLogEntry[];
  adminSessions: AdminSessionRecord[];
  visitorSessions: VisitorSessionRecord[];
  authHeaders: () => Record<string, string>;
  onAuditDataUpdated: (payload: {
    auditLogs: AuditLogEntry[];
    adminSessions: AdminSessionRecord[];
    visitorSessions: VisitorSessionRecord[];
  }) => void;
  onUnauthorized: () => void;
  showToast: (type: 'success' | 'error', text: string) => void;
}

function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-NG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

function formatDuration(seconds?: number): string {
  if (seconds === undefined || seconds === null || Number.isNaN(seconds)) return 'In progress';
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  const remS = s % 60;
  if (mins < 60) return `${mins}m ${remS}s`;
  const hrs = Math.floor(mins / 60);
  const remM = mins % 60;
  return `${hrs}h ${remM}m`;
}

function roleDisplay(role: AdminRole): { label: string; style: string } {
  switch (role) {
    case 'super_admin':
      return {
        label: 'Super Admin',
        style: 'bg-[#125008]/10 text-[#125008] border-[#125008]/25',
      };
    case 'admin':
      return {
        label: 'Manager Admin',
        style: 'bg-indigo-50 text-indigo-800 border-indigo-200',
      };
    case 'finance_manager':
      return {
        label: 'Finance Manager',
        style: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    default:
      return {
        label: 'Content Editor',
        style: 'bg-sky-50 text-sky-800 border-sky-200',
      };
  }
}

function categoryBadgeStyle(cat: AuditActionCategory): string {
  switch (cat) {
    case 'deletion':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    case 'auth':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'orders':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    case 'users':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'content':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function exportCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const esc = (v: string | number) => {
    const str = String(v ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function AuditLogTab({
  auditLogs,
  adminSessions,
  visitorSessions,
  authHeaders,
  onAuditDataUpdated,
  onUnauthorized,
  showToast,
}: AuditLogTabProps) {
  const [subTab, setSubTab] = useState<'admin' | 'website'>('admin');
  const [refreshing, setRefreshing] = useState(false);

  // Admin Audit filters
  const [adminSearch, setAdminSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | AuditActionCategory>('ALL');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  // Website Visitor filters
  const [visitorSearch, setVisitorSearch] = useState('');
  const [expandedVisitorIds, setExpandedVisitorIds] = useState<Record<string, boolean>>({});

  async function handleRefreshAudit() {
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/audit', {
        headers: authHeaders(),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'Could not refresh audit logs.');
        return;
      }
      onAuditDataUpdated({
        auditLogs: json.auditLogs || [],
        adminSessions: json.adminSessions || [],
        visitorSessions: json.visitorSessions || [],
      });
      showToast('success', 'Audit trail refreshed.');
    } catch {
      showToast('error', 'Network error refreshing audit trail.');
    } finally {
      setRefreshing(false);
    }
  }

  const adminStats = useMemo(() => {
    const activeSessions = adminSessions.filter((s) => !s.leftAt).length;
    const deletionsCount = auditLogs.filter((l) => l.category === 'deletion').length;
    return {
      totalSessions: adminSessions.length,
      activeSessions,
      totalActions: auditLogs.length,
      deletionsCount,
    };
  }, [adminSessions, auditLogs]);

  const visitorStats = useMemo(() => {
    const activeVisitors = visitorSessions.filter((v) => !v.leftAt).length;
    const identifiedVisitors = visitorSessions.filter(
      (v) => v.visitorLabel && v.visitorLabel !== 'Website Visitor'
    ).length;
    const totalSteps = visitorSessions.reduce((acc, v) => acc + (v.activities?.length || 0), 0);
    const avgSteps =
      visitorSessions.length > 0 ? (totalSteps / visitorSessions.length).toFixed(1) : '0';
    return {
      totalVisits: visitorSessions.length,
      activeVisitors,
      identifiedVisitors,
      avgSteps,
    };
  }, [visitorSessions]);

  const filteredAdminLogs = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    return auditLogs.filter((entry) => {
      if (selectedSessionId && entry.sessionId !== selectedSessionId) return false;
      if (categoryFilter !== 'ALL' && entry.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        entry.actorName.toLowerCase().includes(q) ||
        entry.actorEmail.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.resource.toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q) ||
        entry.ipAddress.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, adminSearch, categoryFilter, selectedSessionId]);

  const filteredVisitors = useMemo(() => {
    const q = visitorSearch.trim().toLowerCase();
    if (!q) return visitorSessions;
    return visitorSessions.filter((v) => {
      return (
        v.visitorLabel.toLowerCase().includes(q) ||
        v.ipAddress.toLowerCase().includes(q) ||
        v.device.toLowerCase().includes(q) ||
        v.entryPage.toLowerCase().includes(q) ||
        v.lastPage.toLowerCase().includes(q) ||
        (v.activities || []).some(
          (step) =>
            step.path.toLowerCase().includes(q) || step.action.toLowerCase().includes(q)
        )
      );
    });
  }, [visitorSessions, visitorSearch]);

  function handleExportAdminAuditCsv() {
    exportCsv(
      `vil-admin-audit-trail-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Timestamp',
        'Session ID',
        'Admin Name',
        'Admin Email',
        'Role',
        'Category',
        'Action',
        'Resource',
        'Details',
        'IP Address',
      ],
      filteredAdminLogs.map((l) => [
        l.timestamp,
        l.sessionId,
        l.actorName,
        l.actorEmail,
        l.actorRole,
        l.category,
        l.action,
        l.resource,
        l.details,
        l.ipAddress,
      ])
    );
  }

  function handleExportVisitorsCsv() {
    exportCsv(
      `vil-website-visitor-audit-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Visitor Session ID',
        'Visitor Name / Label',
        'IP Address',
        'Device',
        'Entry Page',
        'Last Page',
        'Entered At',
        'Left At',
        'Duration (sec)',
        'Activity Trail',
      ],
      filteredVisitors.map((v) => [
        v.id,
        v.visitorLabel,
        v.ipAddress,
        v.device,
        v.entryPage,
        v.lastPage,
        v.enteredAt,
        v.leftAt || 'Active',
        v.durationSeconds ?? '',
        (v.activities || []).map((a) => `${a.action} (${a.path})`).join(' -> '),
      ])
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Sub-Navigation & Live Refresh */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('admin')}
            className={`h-9 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-2 border transition-colors cursor-pointer ${
              subTab === 'admin'
                ? 'bg-[#125008] text-white border-[#125008]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Admin Portal Audit ({adminSessions.length} sessions)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('website')}
            className={`h-9 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-2 border transition-colors cursor-pointer ${
              subTab === 'website'
                ? 'bg-[#125008] text-white border-[#125008]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            Website Visitor Activity ({visitorSessions.length} visits)
          </button>
        </div>

        <button
          type="button"
          onClick={handleRefreshAudit}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh Audit Log'}
        </button>
      </div>

      {/* ===================================================================
          VIEW 1: ADMIN PORTAL SESSIONS & DETAILED ACTION AUDIT TRAIL
      =================================================================== */}
      {subTab === 'admin' && (
        <div className="space-y-6">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Admin Visits Recorded
              </p>
              <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                {adminStats.totalSessions}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">All /admin sign-in sessions</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Currently Active Admins
              </p>
              <p className="mt-1.5 text-2xl font-bold text-[#125008] tabular-nums">
                {adminStats.activeSessions}
              </p>
              <p className="mt-0.5 text-xs text-emerald-700">Open portal sessions</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Actions Audited
              </p>
              <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                {adminStats.totalActions}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">Edits, approvals, logins &amp; exits</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Record Deletions
              </p>
              <p className="mt-1.5 text-2xl font-bold text-rose-700 tabular-nums">
                {adminStats.deletionsCount}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">Super Admin exclusive actions</p>
            </div>
          </div>

          {/* Admin Entry / Exit Sessions Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <LogIn className="w-4 h-4 text-[#125008]" />
                  Admin Portal Entry &amp; Exit Sessions
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tracks who came into <code className="font-mono">/admin</code>, how many actions
                  they performed, and exactly when they left. Click any row to filter actions below.
                </p>
              </div>
              {selectedSessionId && (
                <button
                  type="button"
                  onClick={() => setSelectedSessionId(null)}
                  className="text-xs font-semibold text-[#125008] hover:underline cursor-pointer shrink-0"
                >
                  Clear Session Filter
                </button>
              )}
            </div>

            {adminSessions.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                No admin sessions logged yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase">
                      <th className="py-2.5 px-4 font-semibold">Admin User</th>
                      <th className="py-2.5 px-4 font-semibold">Entered At</th>
                      <th className="py-2.5 px-4 font-semibold">Left At / Status</th>
                      <th className="py-2.5 px-4 font-semibold">Duration</th>
                      <th className="py-2.5 px-4 font-semibold">Actions</th>
                      <th className="py-2.5 px-4 font-semibold">Device &amp; IP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {adminSessions.map((sess) => {
                      const rm = roleDisplay(sess.actorRole);
                      const isSelected = selectedSessionId === sess.id;
                      return (
                        <tr
                          key={sess.id}
                          onClick={() =>
                            setSelectedSessionId(isSelected ? null : sess.id)
                          }
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-[#125008]/5' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900">{sess.actorName}</span>
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${rm.style}`}
                              >
                                {rm.label}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">{sess.actorEmail}</p>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-slate-700 tabular-nums">
                            {formatDateTime(sess.enteredAt)}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {sess.leftAt ? (
                              <div>
                                <span className="inline-flex items-center gap-1 text-slate-700 tabular-nums">
                                  <LogOut className="w-3 h-3 text-slate-400" />
                                  {formatDateTime(sess.leftAt)}
                                </span>
                                {sess.leaveReason && (
                                  <p className="text-[10px] text-slate-500 mt-0.5">
                                    {sess.leaveReason}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <div>
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold text-[11px]">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                  Active now
                                </span>
                                <p className="text-[10px] text-slate-400 mt-0.5">
                                  Last seen {formatDateTime(sess.lastActiveAt)}
                                </p>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap font-mono text-slate-700 tabular-nums">
                            {formatDuration(sess.durationSeconds)}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold tabular-nums">
                              {sess.actionsCount}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <p className="text-slate-700 flex items-center gap-1">
                              <Monitor className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{sess.device}</span>
                            </p>
                            <p className="font-mono text-[11px] text-slate-500">{sess.ipAddress}</p>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Detailed Admin Actions Log */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-[#125008]" />
                    Detailed Admin Actions Log ({filteredAdminLogs.length})
                  </h2>
                  {selectedSessionId && (
                    <p className="text-xs text-[#125008] font-medium mt-0.5">
                      Showing actions for session <code className="font-mono">{selectedSessionId}</code>
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleExportAdminAuditCsv}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer self-start sm:self-auto"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Audit CSV
                </button>
              </div>

              <div className="flex flex-col md:flex-row md:items-center gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={adminSearch}
                    onChange={(e) => setAdminSearch(e.target.value)}
                    placeholder="Search admin name, action, resource, details, IP..."
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#125008]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['ALL', 'All'],
                      ['auth', 'Sign In / Exit'],
                      ['content', 'CMS Edits'],
                      ['orders', 'Payments'],
                      ['users', 'Admin Team'],
                      ['deletion', 'Deletions'],
                      ['navigation', 'Navigation'],
                    ] as const
                  ).map(([cat, label]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`h-8 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        categoryFilter === cat
                          ? 'bg-[#125008] text-white border-[#125008]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredAdminLogs.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                No matching admin actions found.
              </p>
            ) : (
              <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Time</th>
                      <th className="py-2.5 px-4 font-semibold">Admin</th>
                      <th className="py-2.5 px-4 font-semibold">Action</th>
                      <th className="py-2.5 px-4 font-semibold">Resource &amp; Details</th>
                      <th className="py-2.5 px-4 font-semibold">IP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAdminLogs.map((log) => {
                      const rm = roleDisplay(log.actorRole);
                      return (
                        <tr key={log.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 whitespace-nowrap text-slate-600 tabular-nums">
                            {formatDateTime(log.timestamp)}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <p className="font-semibold text-slate-900">{log.actorName}</p>
                            <span
                              className={`inline-block mt-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded border ${rm.style}`}
                            >
                              {rm.label}
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded border font-mono text-[11px] font-semibold ${categoryBadgeStyle(
                                log.category
                              )}`}
                            >
                              {log.action}
                            </span>
                          </td>
                          <td className="py-3 px-4 max-w-md">
                            <p className="font-semibold text-slate-800">{log.resource}</p>
                            <p className="text-slate-600 leading-relaxed mt-0.5">{log.details}</p>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-slate-500">
                            {log.ipAddress}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ===================================================================
          VIEW 2: PUBLIC WEBSITE VISITOR JOURNEYS (ENTRY, ACTIONS, EXIT)
      =================================================================== */}
      {subTab === 'website' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Website Visits
              </p>
              <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                {visitorStats.totalVisits}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">Recorded visitor sessions</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Active On Site
              </p>
              <p className="mt-1.5 text-2xl font-bold text-[#125008] tabular-nums">
                {visitorStats.activeVisitors}
              </p>
              <p className="mt-0.5 text-xs text-emerald-700">Have not left yet</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Identified Customers
              </p>
              <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                {visitorStats.identifiedVisitors}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">Ordered, messaged, or subscribed</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Avg Actions / Visit
              </p>
              <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                {visitorStats.avgSteps}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">Page views &amp; submissions</p>
            </div>
          </div>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={visitorSearch}
                  onChange={(e) => setVisitorSearch(e.target.value)}
                  placeholder="Search visitor name/email, page visited, IP, device..."
                  className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#125008]"
                />
              </div>
              <button
                type="button"
                onClick={handleExportVisitorsCsv}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer self-start sm:self-auto"
              >
                <Download className="w-3.5 h-3.5" />
                Export Visitors CSV
              </button>
            </div>

            {filteredVisitors.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                No website visitor sessions recorded yet. Browse the live website to see entries
                appear in real time.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredVisitors.map((v) => {
                  const isExpanded = Boolean(expandedVisitorIds[v.id]);
                  const isIdentified = v.visitorLabel && v.visitorLabel !== 'Website Visitor';
                  return (
                    <div key={v.id} className="p-4 hover:bg-slate-50/60 space-y-3">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                              {isIdentified ? (
                                <UserCheck className="w-4 h-4 text-[#125008]" />
                              ) : (
                                <Users className="w-4 h-4 text-slate-400" />
                              )}
                              {v.visitorLabel}
                            </span>
                            {v.leftAt ? (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                Left Website
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Active on Website
                              </span>
                            )}
                            <span className="text-[11px] text-slate-500 font-mono">
                              {v.device} • {v.ipAddress}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                            <span>
                              Entered:{' '}
                              <strong className="text-slate-800 tabular-nums">
                                {formatDateTime(v.enteredAt)}
                              </strong>{' '}
                              on <code className="font-mono text-[#125008]">{v.entryPage}</code>
                            </span>
                            <span>
                              Left:{' '}
                              <strong className="text-slate-800 tabular-nums">
                                {v.leftAt ? formatDateTime(v.leftAt) : 'Still browsing'}
                              </strong>
                              {v.lastPage && (
                                <>
                                  {' '}
                                  (last page:{' '}
                                  <code className="font-mono text-slate-800">{v.lastPage}</code>)
                                </>
                              )}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono text-slate-700 tabular-nums">
                              <Clock className="w-3 h-3 text-slate-400" />
                              {formatDuration(v.durationSeconds)}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedVisitorIds((prev) => ({
                              ...prev,
                              [v.id]: !prev[v.id],
                            }))
                          }
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer shrink-0 self-start lg:self-auto"
                        >
                          <span>
                            {v.activities.length} Step{v.activities.length === 1 ? '' : 's'}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
                          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                            Chronological Visitor Activity Trail
                          </p>
                          <ol className="space-y-1.5 text-xs">
                            {v.activities.map((step, idx) => (
                              <li
                                key={`${v.id}-${idx}`}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 py-1 border-b border-slate-200/70 last:border-b-0"
                              >
                                <span className="flex items-center gap-2 text-slate-800">
                                  <span className="w-5 h-5 rounded-full bg-white border border-slate-300 text-[10px] font-mono font-bold text-slate-600 flex items-center justify-center shrink-0">
                                    {idx + 1}
                                  </span>
                                  <span className="font-medium">{step.action}</span>
                                  <code className="text-[11px] font-mono text-[#125008] bg-white px-1.5 py-0.5 rounded border border-slate-200">
                                    {step.path}
                                  </code>
                                </span>
                                <span className="text-[11px] text-slate-500 tabular-nums pl-7 sm:pl-0">
                                  {formatDateTime(step.timestamp)}
                                </span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
