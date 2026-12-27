'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';

interface RuleItem {
  id: string;
  title: string;
  category: string;
  content: string | null;
  effectiveDate: string | null;
  isPublished: boolean;
  sortOrder: number;
}

export function TpoRulesManager({
  canManage,
  onChanged,
}: {
  canManage: boolean;
  onChanged?: () => void;
}) {
  const [items, setItems] = useState<RuleItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [content, setContent] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [isPublished, setIsPublished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    if (!canManage) return;
    setLoadingList(true);
    setError(null);
    try {
      const res = await apiFetch<{ items: RuleItem[] }>('/tpo/rules');
      if (!res.success) {
        setError(res.error?.message ?? 'Unable to load rules.');
        return;
      }
      setItems(res.data?.items ?? []);
    } catch {
      setError('Unable to reach rules service.');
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
    setCategory('');
    setContent('');
    setSortOrder('0');
    setIsPublished(false);
  }

  function startEdit(item: RuleItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setContent(item.content ?? '');
    setSortOrder(String(item.sortOrder));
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
        category: category.trim(),
        content: content.trim(),
        sortOrder: Number(sortOrder) || 0,
      };

      const res = editingId
        ? await apiFetch(`/tpo/rules/${editingId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiFetch('/tpo/rules', {
            method: 'POST',
            body: JSON.stringify({ ...payload, isPublished }),
          });

      if (!res.success) {
        setError(res.error?.message ?? 'Failed to save rule.');
        return;
      }

      setFeedback(editingId ? 'Rule updated.' : 'Rule created.');
      resetForm();
      await loadItems();
      onChanged?.();
    } finally {
      setSaving(false);
    }
  }

  async function runPublishAction(id: string, action: 'publish' | 'unpublish') {
    setError(null);
    setFeedback(null);
    const res = await apiFetch(`/tpo/rules/${id}/${action}`, { method: 'POST' });
    if (!res.success) {
      setError(res.error?.message ?? `Failed to ${action} rule.`);
      return;
    }
    setFeedback(`Rule ${action}ed.`);
    await loadItems();
    onChanged?.();
  }

  async function handleDelete(id: string) {
    setError(null);
    setFeedback(null);
    const res = await apiFetch(`/tpo/rules/${id}`, { method: 'DELETE' });
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to delete rule.');
      return;
    }
    setFeedback('Rule deleted.');
    await loadItems();
    onChanged?.();
  }

  if (!canManage) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        Your TPO account does not have <code>canManageRules</code> permission. Contact the Super
        Admin to enable Rules &amp; Regulations management.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Edit Rule Document' : 'Create Rule / Regulation'}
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="rule-title" className="block text-xs font-medium text-slate-700">
                Title
              </label>
              <input
                id="rule-title"
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="rule-cat" className="block text-xs font-medium text-slate-700">
                Category
              </label>
              <input
                id="rule-cat"
                type="text"
                required
                minLength={2}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. General, Conduct"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="rule-content" className="block text-xs font-medium text-slate-700">
              Policy / Rule Content
            </label>
            <textarea
              id="rule-content"
              required
              minLength={5}
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="w-32">
              <label htmlFor="rule-sort" className="block text-xs font-medium text-slate-700">
                Sort Order
              </label>
              <input
                id="rule-sort"
                type="number"
                min={0}
                max={1000}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {!editingId && (
              <label className="mt-5 flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                Publish immediately
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : editingId ? 'Update Rule' : 'Create Rule'}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Manage Rules &amp; Regulations</h2>
        {loadingList ? (
          <p className="mt-4 text-sm text-slate-500">Loading rules...</p>
        ) : items.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No rules created yet.</p>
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
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {item.category}
                    </span>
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
                  <p className="mt-1 line-clamp-1 text-xs text-slate-500">{item.content}</p>
                </div>

                <div className="flex flex-wrap shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  {item.isPublished ? (
                    <button
                      type="button"
                      onClick={() => void runPublishAction(item.id, 'unpublish')}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Unpublish
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void runPublishAction(item.id, 'publish')}
                      className="rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                    >
                      Publish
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
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
