'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';

interface HigherEdItem {
  id: string;
  title: string;
  content: string | null;
  externalUrl: string | null;
  isPublished: boolean;
}

interface Placeholders {
  lorStatus: string;
  norStatus: string;
}

export function TpoHigherEdManager({
  canManage,
  onChanged,
}: {
  canManage: boolean;
  onChanged?: () => void;
}) {
  const [items, setItems] = useState<HigherEdItem[]>([]);
  const [placeholders, setPlaceholders] = useState<Placeholders>({
    lorStatus: 'COMING_SOON',
    norStatus: 'COMING_SOON',
  });
  const [loadingList, setLoadingList] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    if (!canManage) return;
    setLoadingList(true);
    setError(null);
    try {
      const res = await apiFetch<{ items: HigherEdItem[]; placeholders: Placeholders }>(
        '/tpo/higher-education'
      );
      if (!res.success) {
        setError(res.error?.message ?? 'Unable to load higher education resources.');
        return;
      }
      setItems(res.data?.items ?? []);
      if (res.data?.placeholders) {
        setPlaceholders(res.data.placeholders);
      }
    } catch {
      setError('Unable to reach higher education service.');
    } finally {
      setLoadingList(false);
    }
  }, [canManage]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setContent('');
    setExternalUrl('');
    setIsPublished(true);
  }

  function startEdit(item: HigherEdItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setContent(item.content ?? '');
    setExternalUrl(item.externalUrl ?? '');
    setIsPublished(item.isPublished);
    setError(null);
    setFeedback(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSaving(true);

    try {
      const payload = {
        title: title.trim(),
        content: content.trim(),
        externalUrl: externalUrl.trim(),
        isPublished,
      };

      const res = editingId
        ? await apiFetch(`/tpo/higher-education/${editingId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiFetch('/tpo/higher-education', {
            method: 'POST',
            body: JSON.stringify(payload),
          });

      if (!res.success) {
        setError(res.error?.message ?? 'Failed to save resource.');
        return;
      }

      setFeedback(editingId ? 'Higher education resource updated.' : 'Higher education resource created.');
      resetForm();
      await loadItems();
      onChanged?.();
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(item: HigherEdItem) {
    setError(null);
    setFeedback(null);
    const res = await apiFetch(`/tpo/higher-education/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isPublished: !item.isPublished }),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to update publish status.');
      return;
    }
    setFeedback(item.isPublished ? 'Resource unpublished.' : 'Resource published.');
    await loadItems();
    onChanged?.();
  }

  async function handleDelete(id: string) {
    setError(null);
    setFeedback(null);
    const res = await apiFetch(`/tpo/higher-education/${id}`, { method: 'DELETE' });
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to delete resource.');
      return;
    }
    setFeedback('Resource deleted.');
    await loadItems();
    onChanged?.();
  }

  if (!canManage) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        Your TPO account does not have <code>canManageHigherEd</code> permission. Contact the Super
        Admin to enable Higher Education management.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* LOR / NOR Read-Only Status Banner */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">LOR &amp; NOR Feature Status</h2>
        <p className="mt-1 text-xs text-slate-500">
          LOR and NOR workflows are disabled pending official college confirmation.
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
            <span className="font-semibold text-slate-800">LOR:</span>
            <span className="rounded bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
              {placeholders.lorStatus}
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
            <span className="font-semibold text-slate-800">NOR:</span>
            <span className="rounded bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
              {placeholders.norStatus}
            </span>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Edit Higher Education Resource' : 'Add Higher Education Resource'}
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
              <label htmlFor="he-title" className="block text-xs font-medium text-slate-700">
                Title
              </label>
              <input
                id="he-title"
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="he-url" className="block text-xs font-medium text-slate-700">
                External URL (Optional)
              </label>
              <input
                id="he-url"
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="he-content" className="block text-xs font-medium text-slate-700">
              Guidance Content (Optional)
            </label>
            <textarea
              id="he-content"
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
            />
            Published
          </label>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : editingId ? 'Update Resource' : 'Create Resource'}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Higher Education Resources</h2>
        {loadingList ? (
          <p className="mt-4 text-sm text-slate-500">Loading higher education resources...</p>
        ) : items.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No higher education resources added yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-slate-900">{item.title}</p>
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                        item.isPublished
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.isPublished ? 'PUBLISHED' : 'DRAFT'}
                    </span>
                  </div>
                  {item.content && (
                    <p className="mt-1 line-clamp-1 text-xs text-slate-500">{item.content}</p>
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
                  <button
                    type="button"
                    onClick={() => void togglePublish(item)}
                    className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {item.isPublished ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
