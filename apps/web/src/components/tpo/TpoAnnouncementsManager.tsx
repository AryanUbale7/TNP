'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';

interface ManagedAnnouncement {
  id: string;
  title: string;
  body: string;
  externalUrl: string | null;
  priority: number;
  status: 'DRAFT' | 'PUBLISHED' | 'DEACTIVATED';
  publishAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function TpoAnnouncementsManager({ canManage, onChanged }: { canManage: boolean; onChanged: () => void }) {
  const [items, setItems] = useState<ManagedAnnouncement[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [priority, setPriority] = useState('0');
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>('PUBLISHED');
  const [expiresAt, setExpiresAt] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadItems = useCallback(async () => {
    if (!canManage) return;
    const res = await apiFetch<{ items: ManagedAnnouncement[] }>('/tpo/announcements?limit=50');
    if (res.success && res.data?.items) {
      setItems(res.data.items);
    }
  }, [canManage]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setBody('');
    setExternalUrl('');
    setPriority('0');
    setStatus('PUBLISHED');
    setExpiresAt('');
  }

  function startEdit(item: ManagedAnnouncement) {
    setEditingId(item.id);
    setTitle(item.title);
    setBody(item.body);
    setExternalUrl(item.externalUrl ?? '');
    setPriority(String(item.priority));
    setExpiresAt(toDatetimeLocalValue(item.expiresAt));
    setFeedback(null);
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    setLoading(true);

    try {
      const expiresIso = expiresAt ? new Date(expiresAt).toISOString() : null;
      if (editingId) {
        const res = await apiFetch(`/tpo/announcements/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title,
            body,
            externalUrl: externalUrl.trim(),
            priority: Number(priority) || 0,
            expiresAt: expiresIso,
          }),
        });
        if (!res.success) {
          setError(res.error?.message ?? 'Failed to update announcement.');
          return;
        }
        setFeedback('Announcement updated.');
      } else {
        const res = await apiFetch('/tpo/announcements', {
          method: 'POST',
          body: JSON.stringify({
            title,
            body,
            externalUrl: externalUrl.trim(),
            priority: Number(priority) || 0,
            status,
            expiresAt: expiresIso,
          }),
        });
        if (!res.success) {
          setError(res.error?.message ?? 'Failed to create announcement.');
          return;
        }
        setFeedback('Announcement created.');
      }
      resetForm();
      await loadItems();
      onChanged();
    } finally {
      setLoading(false);
    }
  }

  async function runAction(id: string, action: 'publish' | 'unpublish' | 'deactivate') {
    setError(null);
    setFeedback(null);
    const res = await apiFetch(`/tpo/announcements/${id}/${action}`, { method: 'POST' });
    if (!res.success) {
      setError(res.error?.message ?? `Failed to ${action} announcement.`);
      return;
    }
    setFeedback(`Announcement ${action}ed.`);
    await loadItems();
    onChanged();
  }

  async function handleDelete(id: string) {
    setError(null);
    setFeedback(null);
    const res = await apiFetch(`/tpo/announcements/${id}`, { method: 'DELETE' });
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to delete announcement.');
      return;
    }
    setFeedback('Announcement deleted.');
    await loadItems();
    onChanged();
  }

  if (!canManage) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        Your TPO account does not currently have <code>canManageAnnouncements</code> permission.
        Contact the Super Admin to enable announcement management.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Edit Announcement' : 'Create Homepage Announcement'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-slate-600 underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
        {feedback && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {feedback}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ann-title" className="block text-xs font-medium text-slate-700">
                Title
              </label>
              <input
                id="ann-title"
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="e.g. Campus Orientation Schedule"
              />
            </div>

            <div>
              <label htmlFor="ann-url" className="block text-xs font-medium text-slate-700">
                External URL (Optional)
              </label>
              <input
                id="ann-url"
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="https://..."
              />
            </div>
          </div>

          <div>
            <label htmlFor="ann-body" className="block text-xs font-medium text-slate-700">
              Announcement Details
            </label>
            <textarea
              id="ann-body"
              required
              minLength={5}
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="ann-priority" className="block text-xs font-medium text-slate-700">
                Priority (0–100)
              </label>
              <input
                id="ann-priority"
                type="number"
                min={0}
                max={100}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="ann-expires" className="block text-xs font-medium text-slate-700">
                Expiry Date &amp; Time (Optional)
              </label>
              <input
                id="ann-expires"
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {!editingId && (
              <div>
                <label htmlFor="ann-status" className="block text-xs font-medium text-slate-700">
                  Initial Status
                </label>
                <select
                  id="ann-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'DRAFT' | 'PUBLISHED')}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="PUBLISHED">Publish Immediately</option>
                  <option value="DRAFT">Save as Draft</option>
                </select>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {loading ? 'Saving...' : editingId ? 'Update Announcement' : 'Create Announcement'}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Manage Announcements</h2>
        <div className="mt-4 space-y-3">
          {items.length === 0 ? (
            <p className="text-sm text-slate-500">No announcements created yet.</p>
          ) : (
            items.map((item) => {
              const isExpired =
                item.expiresAt !== null && new Date(item.expiresAt).getTime() <= Date.now();
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-slate-900">{item.title}</p>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {item.status}
                      </span>
                      {isExpired && (
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                          EXPIRED
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-slate-500">{item.body}</p>
                    {item.expiresAt && (
                      <p className="mt-1 text-[11px] text-slate-400">
                        Expires: {new Date(item.expiresAt).toLocaleString()}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    {item.status !== 'PUBLISHED' ? (
                      <button
                        type="button"
                        onClick={() => void runAction(item.id, 'publish')}
                        className="rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                      >
                        Publish
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void runAction(item.id, 'unpublish')}
                        className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Unpublish
                      </button>
                    )}
                    {item.status !== 'DEACTIVATED' && (
                      <button
                        type="button"
                        onClick={() => void runAction(item.id, 'deactivate')}
                        className="rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100"
                      >
                        Deactivate
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
