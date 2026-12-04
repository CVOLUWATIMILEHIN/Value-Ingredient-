# Security Summary

**Reviewed Files**: 14
**Issues Resolved**: 9

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Raw AI & Server Error Exposure | `server/app.ts` | 1585, 1699 | Receipt verification and fallback handlers returned raw SDK error text and environment variable configuration hints to public callers. | High | Fixed | Replaced detailed backend failure messages with generic user-safe notices while logging internal diagnostics server-side only. |
| Client Error Masking | `src/App.tsx`, `src/components/ErrorBoundary.tsx` | 85, 111, 130 | Unhandled runtime or lazy-route rendering errors could crash views and expose raw component details in the browser. | Medium | Fixed | Added a global `ErrorBoundary` wrapping both public pages and the lazy Admin Portal to display a calm branded fallback screen without stack details. |
| Missing Brute-Force & Abuse Rate Limits | `server/app.ts` | 654 | Public auth, order, contact, newsletter, lookup, and AI receipt verification endpoints accepted unlimited rapid requests per IP. | High | Fixed | Added bounded sliding-window IP rate limiters (`10 req / 15 min` on auth and AI verification; `15 req / 10 min` on orders, lookup, and contact forms). |
| Account Enumeration on Login | `server/app.ts` | 874 | Login returned distinct HTTP status codes and messages for inactive vs. non-existent admin emails and skipped password hashing when email was absent. | Medium | Fixed | Unified invalid and inactive account rejections to `401 Invalid credentials.` with dummy timing-equalized hashing when an email is missing. |
| Client-Controlled Order Pricing | `server/app.ts` | 1380 | Order submission trusted arbitrary client-supplied item names, custom product IDs, and client prices without catalog verification or pack-size scaling. | High | Fixed | Enforced strict in-stock catalog lookups (`db.products`) and server-side packaging multipliers so attackers cannot forge or discount order totals. |
| Public Order Lookup Data Exposure | `server/app.ts` | 1510 | Order tracking returned full customer surnames, bank account numbers, and transfer sender names to unauthenticated callers. | Medium | Fixed | Validated reference IDs, masked customer surnames to initials (`Adebayo O.`), and omitted extracted banking account and sender name fields from public lookups. |
| Unverified Image File Signatures | `server/app.ts` | 193, 1819 | Image upload and receipt endpoints checked only base64 prefixes, allowing non-image payloads disguised under an `image/png` header. | High | Fixed | Added binary magic-byte header verification (`PNG`, `JPEG`, `GIF`, `WEBP`) across uploads, orders, and receipt checks, plus `default-src 'none'` and `nosniff` headers on `/uploads`. |
| Stale Session Persistence After Password/Role Change | `server/app.ts` | 249 | Previously issued Bearer tokens remained valid after a user's password was changed/reset or their admin role was altered. | High | Fixed | Embedded password update timestamp (`pat`) and role checks inside signed tokens, rotating tokens on password change so old tokens revoke immediately. |
| Prototype Pollution & Static Seeded Secret | `server/app.ts`, `data/cms-db.json`, `vercel.json` | 111, 126, 2 | Seeded database JSON committed a static signing secret literal, `getSigningSecret` had a hardcoded literal fallback, and JSON bodies did not strip prototype keys. | Medium | Fixed | Removed static secret strings in favor of runtime cryptographic random generation, stripped `__proto__`/`constructor`/`prototype` keys on all inputs, and added CSP/Permissions-Policy headers. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Dependency Audit | `bun.lock` | `bun audit` across 261 packages reported 0 known vulnerabilities. |
| API Keys & Secrets | `server/app.ts`, `.env.example` | `GEMINI_API_KEY`, `ADMIN_PASSCODE`, and `SESSION_SECRET` remain strictly server-side (`process.env`) and never appear in frontend bundles or public responses. |
| Password Storage | `server/cmsStore.ts` | Admin passwords are salted with 16 random bytes and hashed with `crypto.scryptSync` + constant-time `crypto.timingSafeEqual` verification. |
| Multi-Tier RBAC Enforcement | `server/app.ts` | Protected `/api/admin/*` endpoints verify signed Bearer tokens and enforce role permissions (`super_admin` exclusively required for all `DELETE` routes and Audit Trail). |
| XSS & HTML Output Safety | `src/` | React JSX text rendering is used consistently without `dangerouslySetInnerHTML`, `innerHTML`, or `eval`; CMS URLs and images pass protocol and domain allowlists. |
| Malformed Request Masking | `server/app.ts`, `server.ts` | Global error middleware masks malformed JSON (`400`), malformed URLs (`400`), oversized bodies (`413`), and runtime errors (`500`) without leaking stack traces or file paths. |

---

## PoC Verification

### 1. Masked AI Payment & Internal Server Error Responses

#### Summary
| Field | Value |
|---|---|
| Issue Type | Sensitive Internal Diagnostic Leakage |
| Impact | High |
| Affected File | `server/app.ts:1585`, `server/app.ts:1699`, `server/app.ts:2725` |
| Test Scenario | Send `POST /api/verify-payment` without an active Gemini configuration, and send malformed JSON (`{bad-json`) to `POST /api/contact`. |

#### How It Was Fixed
Removed environment variable names and raw exception strings from `/api/verify-payment` error responses (`503` and `502`) and ensured the global Express error handler returns uniform JSON errors without stack traces or internal file paths.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST /api/verify-payment` checks `process.env.GEMINI_API_KEY` at `server/app.ts:1585`. | Enters guard when key is absent |
| 2 | Server returns `503` JSON containing only `"Automated receipt verification is temporarily unavailable. Our accounts team will verify your transfer manually."` | Zero env variable or SDK names revealed |
| 3 | Malformed `{bad-json` reaches `attachErrorHandler` at `server/app.ts:2725` as a `SyntaxError`. | Returns `400 {"ok":false,"error":"Invalid request format."}` |

#### Conclusion
**Fix Verified** - Neither public endpoints nor global exception handlers reveal stack traces, configuration details, or internal error messages.

---

### 2. Server-Side Order Pricing Integrity

#### Summary
| Field | Value |
|---|---|
| Issue Type | Client-Side Price & Custom Item Tampering |
| Impact | High |
| Affected File | `server/app.ts:1380` |
| Test Scenario | Submit `POST /api/order` with `{ lineItems: [{ productId: "custom", name: "Hack", quantity: 1, unitPriceNgn: 1 }] }`. |

#### How It Was Fixed
Replaced client-trusted item pricing with mandatory in-stock product lookup against `db.products` and server-computed packaging size multipliers (`PACKAGING_MULTIPLIER`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request reaches `POST /api/order` (`server/app.ts:1380`). | Validates customer contact fields first |
| 2 | Catalog lookup at `server/app.ts:1402` searches `db.products` for an active, in-stock matching item. | `"custom"` fails catalog match |
| 3 | Handler immediately responds `400` (`"One or more selected items are unavailable..."`) before saving any order. | Spoofed order rejected |

#### Conclusion
**Fix Verified** - Attackers cannot inject unlisted items or tamper with order prices on checkout.

---

### 3. Magic-Byte Verification on Disguised Image Uploads

#### Summary
| Field | Value |
|---|---|---|
| Issue Type | Malicious File Masquerading as Image |
| Impact | High |
| Affected File | `server/app.ts:193`, `server/app.ts:1461`, `server/app.ts:1819` |
| Test Scenario | Submit `data:image/png;base64,PGh0bWw+PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0PjwvaHRtbD4=` (`<html><script>alert(1)</script></html>`) as a receipt or upload image. |

#### How It Was Fixed
Added `verifyImageMagicBytes` to decode uploaded base64 buffers and validate genuine PNG, JPEG, GIF, or WEBP file header signatures before accepting or persisting uploads.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Base64 payload passes regex prefix check (`data:image/png;base64,...`). | Decoded into `Buffer` |
| 2 | `verifyImageMagicBytes` inspects leading bytes for `89 50 4E 47 0D 0A 1A 0A` at `server/app.ts:196`. | Detects ASCII `<html` bytes instead of PNG header |
| 3 | Endpoint rejects the payload with `400` (`"Uploaded payment receipt must be a valid PNG, JPG, GIF, or WEBP image under 3MB."`). | Disguised HTML/script blocked |

#### Conclusion
**Fix Verified** - Non-image files masquerading with image data-URL MIME headers are rejected cleanly.

---

### 4. Admin Login Enumeration & Brute-Force Protection

#### Summary
| Field | Value |
|---|---|
| Issue Type | Account Enumeration & Credential Brute Force |
| Impact | High |
| Affected File | `server/app.ts:654`, `server/app.ts:874` |
| Test Scenario | Send 11 rapid failed `POST /api/admin/auth/login` requests for unknown and deactivated emails. |

#### How It Was Fixed
Placed `authRateLimiter` (`10 attempts / 15 min` per IP) before login, equalized response timing with dummy `scrypt` hashing for missing emails, and unified failure errors to `401 Invalid credentials.`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Requests 1–10 pass `authRateLimiter` (`server/app.ts:654`) and reach `login` (`server/app.ts:874`). | Return uniform `401 {"ok":false,"error":"Invalid credentials."}` |
| 2 | Missing emails execute dummy `verifyPassword` timing match. | No response-time leak between valid and invalid emails |
| 3 | Request 11 exceeds IP bucket threshold (`10`). | Blocked with `429` + `Retry-After` header |

#### Conclusion
**Fix Verified** - Attackers cannot brute-force admin passwords or enumerate admin account existence/status.

---

### 5. Prototype Pollution Scrubbing & Public PII Masking

#### Summary
| Field | Value |
|---|---|
| Issue Type | Prototype Key Injection & Public Order PII Exposure |
| Impact | Medium |
| Affected File | `server/app.ts:126`, `server/app.ts:641`, `server/app.ts:1510` |
| Test Scenario | Send `{"__proto__":{"polluted":"yes"}}` in JSON body and query `GET /api/orders/lookup/VIL-ORD-2026-991A`. |

#### How It Was Fixed
Added recursive `stripDangerousKeys` middleware on `req.body` and `req.query`, and applied `maskPersonName` plus redacted banking/sender fields on public order lookups.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Sanitizer middleware (`server/app.ts:641`) copies JSON payloads into null-prototype objects omitting `__proto__`, `constructor`, and `prototype`. | `({}).polluted` stays `undefined` |
| 2 | `GET /api/orders/lookup/VIL-ORD-2026-991A` applies `maskPersonName` (`server/app.ts:1527`) and returns redacted verification fields (`server/app.ts:1533`). | Returns `"Adebayo O."` with `senderName: undefined` and `detectedAccountNumber: undefined` |

#### Conclusion
**Fix Verified** - Prototype pollution payloads are neutralized at ingress and unauthenticated order lookups expose no full customer names or bank sender identifiers.
