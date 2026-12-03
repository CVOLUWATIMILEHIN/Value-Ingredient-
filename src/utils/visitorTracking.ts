let currentVisitorSessionId: string | null = null;
let lastTrackedPath = '/';

export function getVisitorSessionId(): string {
  if (!currentVisitorSessionId) {
    const rand = Math.random().toString(36).slice(2, 10).toUpperCase();
    currentVisitorSessionId = `VIS-${Date.now().toString(36).toUpperCase()}-${rand}`;
  }
  return currentVisitorSessionId;
}

export function trackPublicVisit(pagePath: string, action?: string): void {
  if (!pagePath || pagePath === '/admin' || pagePath.startsWith('/admin/')) return;
  lastTrackedPath = pagePath;
  const sessionId = getVisitorSessionId();
  fetch('/api/analytics/visit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId,
      path: pagePath,
      action: action || `Visited ${pagePath}`,
    }),
    keepalive: true,
  }).catch(() => {
    // Non-blocking analytics call
  });
}

export function trackPublicLeave(): void {
  if (!currentVisitorSessionId) return;
  const payload = JSON.stringify({
    sessionId: currentVisitorSessionId,
    lastPage: lastTrackedPath,
  });
  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    navigator.sendBeacon('/api/analytics/leave', new Blob([payload], { type: 'text/plain' }));
  } else {
    fetch('/api/analytics/leave', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  }
}

export function trackAdminLeave(token: string | null, reason: string): void {
  if (!token) return;
  fetch('/api/admin/audit/leave', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ reason }),
    keepalive: true,
  }).catch(() => {});
}
