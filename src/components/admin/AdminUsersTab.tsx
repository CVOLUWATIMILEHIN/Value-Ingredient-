import React, { useState } from 'react';
import {
  Check,
  KeyRound,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import type { AdminRole, AdminUserPublic } from '../../types/cms';

interface CurrentAdminInfo {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isEnvOwner: boolean;
}

interface AdminUsersTabProps {
  currentUser: CurrentAdminInfo;
  users: AdminUserPublic[];
  authHeaders: () => Record<string, string>;
  onUsersUpdated: (users: AdminUserPublic[]) => void;
  onUnauthorized: () => void;
  showToast: (type: 'success' | 'error', text: string) => void;
}

const ROLE_LABELS: Record<AdminRole, { label: string; desc: string; badge: string }> = {
  super_admin: {
    label: 'Super Admin',
    desc: 'Full control over CMS, orders, users, audit trail, and the ONLY role allowed to delete any record.',
    badge: 'bg-[#125008]/10 text-[#125008] border-[#125008]/25',
  },
  admin: {
    label: 'Manager Admin (No Delete)',
    desc: 'Can do everything like Super Admin (CMS, products, payments, creating editors/finance admins) EXCEPT deleting any record or viewing Audit Trail.',
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  content_editor: {
    label: 'Content Editor',
    desc: 'Can create & edit pages, blog posts, products, services, gallery, testimonials, and website copy. Cannot delete records or approve payments.',
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  finance_manager: {
    label: 'Finance Manager',
    desc: 'Can inspect bank transfer receipts, run AI verification, confirm/reject payments, and export CSVs. Cannot edit CMS pages or delete records.',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};

const ROLE_MATRIX: Array<{
  role: AdminRole;
  cmsEdit: boolean;
  payments: boolean;
  manageStaff: string;
  deleteRecords: boolean;
  auditTrail: boolean;
}> = [
  {
    role: 'super_admin',
    cmsEdit: true,
    payments: true,
    manageStaff: 'All Roles',
    deleteRecords: true,
    auditTrail: true,
  },
  {
    role: 'admin',
    cmsEdit: true,
    payments: true,
    manageStaff: 'Non-Super Roles',
    deleteRecords: false,
    auditTrail: false,
  },
  {
    role: 'content_editor',
    cmsEdit: true,
    payments: false,
    manageStaff: 'None',
    deleteRecords: false,
    auditTrail: false,
  },
  {
    role: 'finance_manager',
    cmsEdit: false,
    payments: true,
    manageStaff: 'None',
    deleteRecords: false,
    auditTrail: false,
  },
];

export function AdminUsersTab({
  currentUser,
  users,
  authHeaders,
  onUsersUpdated,
  onUnauthorized,
  showToast,
}: AdminUsersTabProps) {
  const isSuperAdmin = currentUser.role === 'super_admin';
  const canManageTeam = currentUser.role === 'super_admin' || currentUser.role === 'admin';

  // Create new admin user state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AdminRole>('admin');
  const [creating, setCreating] = useState(false);

  // Reset password draft per user
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');

  // Own password update state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newOwnPassword, setNewOwnPassword] = useState('');
  const [confirmOwnPassword, setConfirmOwnPassword] = useState('');
  const [updatingOwnPwd, setUpdatingOwnPwd] = useState(false);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.trim().length < 6) {
      showToast('error', 'Enter a name, valid email, and password (min 6 characters).');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password: password.trim(),
          role,
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'Could not create admin user.');
        return;
      }
      onUsersUpdated(json.users);
      setName('');
      setEmail('');
      setPassword('');
      setRole('admin');
      showToast('success', json.message || 'Admin user created.');
    } catch {
      showToast('error', 'Network error while creating admin user.');
    } finally {
      setCreating(false);
    }
  }

  async function handleUpdateUser(
    userId: string,
    patch: { role?: AdminRole; active?: boolean; newPassword?: string }
  ) {
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(patch),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'Could not update admin user.');
        return;
      }
      onUsersUpdated(json.users);
      if (patch.newPassword) {
        setResetTargetId(null);
        setResetPasswordVal('');
        showToast('success', 'User password reset successfully.');
      } else {
        showToast('success', 'Admin user updated.');
      }
    } catch {
      showToast('error', 'Network error updating admin user.');
    }
  }

  async function handleDeleteUser(userId: string, userName: string) {
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'Could not delete admin user.');
        return;
      }
      onUsersUpdated(json.users);
      showToast('success', `Removed admin user ${userName}.`);
    } catch {
      showToast('error', 'Network error removing admin user.');
    }
  }

  async function handleChangeOwnPassword(e: React.FormEvent) {
    e.preventDefault();
    if (newOwnPassword.trim().length < 6) {
      showToast('error', 'New password must be at least 6 characters.');
      return;
    }
    if (newOwnPassword !== confirmOwnPassword) {
      showToast('error', 'New passwords do not match.');
      return;
    }
    setUpdatingOwnPwd(true);
    try {
      const res = await fetch('/api/admin/auth/change-password', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          currentPassword: currentPassword.trim(),
          newPassword: newOwnPassword.trim(),
        }),
      });
      if (res.status === 401 && !currentPassword) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'Could not update password.');
        return;
      }
      setCurrentPassword('');
      setNewOwnPassword('');
      setConfirmOwnPassword('');
      showToast('success', json.message || 'Your password has been updated.');
    } catch {
      showToast('error', 'Network error updating password.');
    } finally {
      setUpdatingOwnPwd(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Admin Role Permissions Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#125008]" />
            Admin Role Permissions Overview
          </h2>
          <span className="text-xs text-slate-500">Enforced on every backend API endpoint</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                <th className="py-2.5 px-4 font-semibold">Admin Type</th>
                <th className="py-2.5 px-4 font-semibold">Create &amp; Edit CMS</th>
                <th className="py-2.5 px-4 font-semibold">Orders &amp; Payments</th>
                <th className="py-2.5 px-4 font-semibold">Manage Admins</th>
                <th className="py-2.5 px-4 font-semibold">Delete Any Record</th>
                <th className="py-2.5 px-4 font-semibold">Audit Trail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ROLE_MATRIX.map((row) => {
                const meta = ROLE_LABELS[row.role];
                return (
                  <tr key={row.role} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-4">
                      <span
                        className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded border ${meta.badge}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      {row.cmsEdit ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <X className="w-4 h-4 text-slate-300" />
                      )}
                    </td>
                    <td className="py-2.5 px-4">
                      {row.payments ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <X className="w-4 h-4 text-slate-300" />
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 font-medium">{row.manageStaff}</td>
                    <td className="py-2.5 px-4">
                      {row.deleteRecords ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <Check className="w-4 h-4" />
                          Allowed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-600 font-medium">
                          <X className="w-3.5 h-3.5" />
                          Blocked
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4">
                      {row.auditTrail ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <X className="w-4 h-4 text-slate-300" />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {canManageTeam && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Create Admin User Form */}
          <form
            onSubmit={handleCreateUser}
            className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#125008]" />
              <h2 className="text-sm font-bold text-slate-900">Create New Admin User</h2>
            </div>
            <p className="text-xs text-slate-500">
              Add an administrator who can sign in at{' '}
              <code className="font-mono text-slate-700">/admin</code> with their own email,
              password, and assigned permission tier.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Tunde Falade"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Admin Email Address *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@valueingredientsltd.ng"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Initial Password *
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                autoComplete="new-password"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Admin Type / Role *
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as AdminRole)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white"
              >
                {isSuperAdmin && (
                  <option value="super_admin">
                    Super Admin (Full Control + Delete Any Record + Audit Trail)
                  </option>
                )}
                <option value="admin">
                  Manager Admin (Full Control — Cannot Delete Records)
                </option>
                <option value="content_editor">
                  Content Editor (Pages, Blog, Products, Media — No Delete)
                </option>
                <option value="finance_manager">
                  Finance Manager (Orders &amp; Payment Verification — No Delete)
                </option>
              </select>
              <p className="mt-1.5 text-[11px] text-slate-500">{ROLE_LABELS[role].desc}</p>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full h-10 rounded-lg bg-[#125008] hover:bg-[#0e3f06] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              {creating ? 'Creating Admin...' : 'Create Admin User'}
            </button>
          </form>

          {/* Existing Admin Users Directory */}
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#125008]" />
                Admin Team Accounts ({users.length})
              </h2>
              <span className="text-xs text-slate-500">
                {isSuperAdmin ? 'Super Admin delete enabled' : 'Delete restricted to Super Admin'}
              </span>
            </div>

            {users.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No named admin accounts yet. Use the form on the left to create your first team
                account.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {users.map((u) => {
                  const isSelf = u.id === currentUser.id;
                  const meta = ROLE_LABELS[u.role] || ROLE_LABELS.content_editor;
                  const canEditTarget = isSuperAdmin || u.role !== 'super_admin';
                  return (
                    <div key={u.id} className="p-4 space-y-3 hover:bg-slate-50/60">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold text-slate-900">{u.name}</p>
                            {isSelf && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                You
                              </span>
                            )}
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${meta.badge}`}
                            >
                              {meta.label}
                            </span>
                            {!u.active && (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                                Suspended
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">{u.email}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Added by {u.createdBy || 'admin'}
                            {u.lastLoginAt
                              ? ` • Last sign-in: ${new Date(u.lastLoginAt).toLocaleString('en-NG')}`
                              : ' • Never signed in yet'}
                          </p>
                        </div>

                        {canEditTarget && (
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <select
                              value={u.role}
                              onChange={(e) =>
                                handleUpdateUser(u.id, { role: e.target.value as AdminRole })
                              }
                              className="h-8 px-2 rounded-lg border border-slate-200 text-xs bg-white"
                              aria-label={`Change role for ${u.name}`}
                            >
                              {isSuperAdmin && <option value="super_admin">Super Admin</option>}
                              <option value="admin">Manager Admin (No Delete)</option>
                              <option value="content_editor">Content Editor</option>
                              <option value="finance_manager">Finance Manager</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => {
                                setResetTargetId(resetTargetId === u.id ? null : u.id);
                                setResetPasswordVal('');
                              }}
                              className="h-8 px-2.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                              title="Reset password"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              Reset
                            </button>

                            {!isSelf && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateUser(u.id, { active: !u.active })}
                                  className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                                    u.active
                                      ? 'border-amber-200 text-amber-800 hover:bg-amber-50'
                                      : 'border-emerald-200 text-emerald-800 hover:bg-emerald-50'
                                  }`}
                                  title={u.active ? 'Suspend account' : 'Reactivate account'}
                                >
                                  {u.active ? (
                                    <>
                                      <UserX className="w-3.5 h-3.5" />
                                      Suspend
                                    </>
                                  ) : (
                                    <>
                                      <UserCheck className="w-3.5 h-3.5" />
                                      Activate
                                    </>
                                  )}
                                </button>

                                {isSuperAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteUser(u.id, u.name)}
                                    className="h-8 px-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                                    title="Delete admin user (Super Admin only)"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {resetTargetId === u.id && canEditTarget && (
                        <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100">
                          <input
                            type="password"
                            value={resetPasswordVal}
                            onChange={(e) => setResetPasswordVal(e.target.value)}
                            placeholder={`Enter new password for ${u.name} (min 6 chars)`}
                            className="flex-1 h-8 px-3 rounded-lg border border-slate-200 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateUser(u.id, { newPassword: resetPasswordVal.trim() })
                            }
                            className="h-8 px-3 rounded-lg bg-[#125008] text-white text-xs font-semibold cursor-pointer"
                          >
                            Save New Password
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Own Account Password Update */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 max-w-xl space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#125008]" />
          <h2 className="text-sm font-bold text-slate-900">Your Account Security</h2>
        </div>
        <p className="text-xs text-slate-600">
          Signed in as <strong className="text-slate-900">{currentUser.name}</strong> (
          {currentUser.email}) — {(ROLE_LABELS[currentUser.role] || ROLE_LABELS.content_editor).label}.
        </p>

        {currentUser.isEnvOwner ? (
          <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
            You signed in using the <code className="font-mono font-semibold">ADMIN_PASSCODE</code>{' '}
            environment secret. You can create individual named Super Admin and team accounts above
            so every administrator has their own audited sign-in.
          </p>
        ) : (
          <form onSubmit={handleChangeOwnPassword} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Current Password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  value={newOwnPassword}
                  onChange={(e) => setNewOwnPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  autoComplete="new-password"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmOwnPassword}
                  onChange={(e) => setConfirmOwnPassword(e.target.value)}
                  autoComplete="new-password"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={updatingOwnPwd}
              className="h-9 px-4 rounded-lg bg-[#125008] hover:bg-[#0e3f06] text-white text-xs font-semibold cursor-pointer"
            >
              {updatingOwnPwd ? 'Updating...' : 'Update My Password'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
