'use client';

import {
  TPO_PERMISSION_KEYS,
  type ContentVisibilityMode,
  type TpoPermissionKey,
  type TpoPermissions,
} from '@tnp/shared';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { apiFetch } from '@/lib/api';

interface TpoRecord {
  id: string;
  email: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
  permissions: TpoPermissions;
}

interface AllowedDomainRecord {
  id: string;
  domain: string;
  isActive: boolean;
}

interface AuditLogRecord {
  id: string;
  action: string;
  actorRole: string | null;
  entityType: string;
  createdAt: string;
}

function SuperAdminPanel() {
  const [tpos, setTpos] = useState<TpoRecord[]>([]);
  const [domains, setDomains] = useState<AllowedDomainRecord[]>([]);
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [visibilityMode, setVisibilityMode] = useState<ContentVisibilityMode>('AUTHENTICATED_ONLY');
  const [newTpoEmail, setNewTpoEmail] = useState('');
  const [newTpoPassword, setNewTpoPassword] = useState('');
  const [newDomain, setNewDomain] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [tpoRes, domRes, logRes, visRes] = await Promise.all([
      apiFetch<{ tpos: TpoRecord[] }>('/admin/tpos'),
      apiFetch<{ domains: AllowedDomainRecord[] }>('/admin/allowed-domains'),
      apiFetch<{ logs: AuditLogRecord[] }>('/admin/audit-logs?limit=15'),
      apiFetch<{ mode: ContentVisibilityMode }>('/admin/settings/visibility'),
    ]);
    if (tpoRes.success && tpoRes.data) setTpos(tpoRes.data.tpos);
    if (domRes.success && domRes.data) setDomains(domRes.data.domains);
    if (logRes.success && logRes.data) setLogs(logRes.data.logs);
    if (visRes.success && visRes.data) setVisibilityMode(visRes.data.mode);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleCreateTpo(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await apiFetch('/admin/tpos', {
      method: 'POST',
      body: JSON.stringify({ email: newTpoEmail, password: newTpoPassword }),
    });
    if (res.success) {
      setNewTpoEmail('');
      setNewTpoPassword('');
      setFeedback('TPO account created.');
      await loadData();
    } else {
      setFeedback(res.error?.message ?? 'Failed to create TPO.');
    }
  }

  async function toggleTpoStatus(tpo: TpoRecord) {
    const nextStatus = tpo.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const res = await apiFetch(`/admin/tpos/${tpo.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.success) {
      await loadData();
    }
  }

  async function togglePermission(tpo: TpoRecord, key: TpoPermissionKey) {
    const res = await apiFetch(`/admin/tpos/${tpo.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        permissions: { [key]: !tpo.permissions[key] },
      }),
    });
    if (res.success) {
      await loadData();
    }
  }

  async function handleAddDomain(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await apiFetch('/admin/allowed-domains', {
      method: 'POST',
      body: JSON.stringify({ domain: newDomain }),
    });
    if (res.success) {
      setNewDomain('');
      setFeedback('Allowed email domain added.');
      await loadData();
    } else {
      setFeedback(res.error?.message ?? 'Failed to add domain.');
    }
  }

  async function toggleDomain(dom: AllowedDomainRecord) {
    const res = await apiFetch(`/admin/allowed-domains/${dom.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !dom.isActive }),
    });
    if (res.success) {
      await loadData();
    }
  }

  async function updateVisibility(mode: ContentVisibilityMode) {
    const res = await apiFetch<{ mode: ContentVisibilityMode }>('/admin/settings/visibility', {
      method: 'PATCH',
      body: JSON.stringify({ mode }),
    });
    if (res.success && res.data) {
      setVisibilityMode(res.data.mode);
      setFeedback(`Content visibility updated to ${res.data.mode}.`);
    }
  }

  return (
    <div className="space-y-8">
      {feedback && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800">
          {feedback}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">TPO Account &amp; Permission Management</h2>
        <form onSubmit={(e) => void handleCreateTpo(e)} className="mt-4 flex flex-wrap gap-3">
          <input
            type="email"
            required
            placeholder="tpo@college-domain"
            value={newTpoEmail}
            onChange={(e) => setNewTpoEmail(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="password"
            minLength={8}
            required
            placeholder="Initial password (min 8)"
            value={newTpoPassword}
            onChange={(e) => setNewTpoPassword(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Create TPO
          </button>
        </form>

        <div className="mt-6 space-y-4">
          {tpos.length === 0 ? (
            <p className="text-sm text-slate-500">No TPO accounts created yet.</p>
          ) : (
            tpos.map((tpo) => (
              <div key={tpo.id} className="rounded-lg border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-900">{tpo.email}</p>
                    <p className="text-xs text-slate-500">Status: {tpo.status}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleTpoStatus(tpo)}
                    className="rounded border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {tpo.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {TPO_PERMISSION_KEYS.map((key) => (
                    <label key={key} className="flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={tpo.permissions[key]}
                        onChange={() => void togglePermission(tpo, key)}
                      />
                      <span>{key}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Content Visibility Policy (Pending College Confirmation)
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Controls whether full announcement listings and details are publicly readable or
          require portal login. The homepage ticker remains public.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void updateVisibility('PUBLIC')}
            className={`rounded-lg border px-4 py-2 text-xs font-medium ${
              visibilityMode === 'PUBLIC'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Public
          </button>
          <button
            type="button"
            onClick={() => void updateVisibility('AUTHENTICATED_ONLY')}
            className={`rounded-lg border px-4 py-2 text-xs font-medium ${
              visibilityMode === 'AUTHENTICATED_ONLY'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Authenticated Only
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Approved College Email Domains</h2>
        <form onSubmit={(e) => void handleAddDomain(e)} className="mt-4 flex flex-wrap gap-3">
          <input
            type="text"
            required
            placeholder="e.g. college.edu.in"
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Add Domain
          </button>
        </form>
        <ul className="mt-4 space-y-2">
          {domains.map((dom) => (
            <li
              key={dom.id}
              className="flex items-center justify-between rounded border border-slate-200 px-3 py-2 text-sm"
            >
              <span>{dom.domain}</span>
              <button
                type="button"
                onClick={() => void toggleDomain(dom)}
                className="text-xs underline text-slate-700"
              >
                {dom.isActive ? 'Active (Disable)' : 'Disabled (Enable)'}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Recent Security Audit Logs</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4">Action</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Entity</th>
                <th className="py-2">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-slate-100">
                  <td className="py-2 pr-4 font-mono">{log.action}</td>
                  <td className="py-2 pr-4">{log.actorRole ?? '-'}</td>
                  <td className="py-2 pr-4">{log.entityType}</td>
                  <td className="py-2">{new Date(log.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function SuperAdminDashboardPage() {
  return (
    <AuthGuard requiredRole="SUPER_ADMIN" title="Super Admin Dashboard">
      {() => <SuperAdminPanel />}
    </AuthGuard>
  );
}
