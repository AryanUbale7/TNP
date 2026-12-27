'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';

interface TrainingResourceItem {
  id: string;
  title: string;
  urlOrKey: string;
  resourceType: 'LINK' | 'PDF' | 'SLIDE' | 'VIDEO_LINK';
}

interface TrainingProgramItem {
  id: string;
  title: string;
  category: 'TECHNICAL' | 'NON_TECHNICAL' | 'WORKSHOP' | 'SEMINAR';
  description: string | null;
  speaker: string | null;
  venueOrLink: string | null;
  eventDate: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  resources: TrainingResourceItem[];
}

export function TpoTrainingsManager({
  canManage,
  onChanged,
}: {
  canManage: boolean;
  onChanged?: () => void;
}) {
  const [items, setItems] = useState<TrainingProgramItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TrainingProgramItem['category']>('TECHNICAL');
  const [description, setDescription] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [venueOrLink, setVenueOrLink] = useState('');
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>('PUBLISHED');
  const [resTitle, setResTitle] = useState<Record<string, string>>({});
  const [resUrl, setResUrl] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    if (!canManage) return;
    setLoadingList(true);
    setError(null);
    try {
      const res = await apiFetch<{ items: TrainingProgramItem[] }>('/tpo/trainings');
      if (!res.success) {
        setError(res.error?.message ?? 'Unable to load training programs.');
        return;
      }
      setItems(res.data?.items ?? []);
    } catch {
      setError('Unable to reach trainings service.');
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
    setCategory('TECHNICAL');
    setDescription('');
    setSpeaker('');
    setVenueOrLink('');
    setStatus('PUBLISHED');
  }

  function startEdit(item: TrainingProgramItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setDescription(item.description ?? '');
    setSpeaker(item.speaker ?? '');
    setVenueOrLink(item.venueOrLink ?? '');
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
        category,
        description: description.trim(),
        speaker: speaker.trim(),
        venueOrLink: venueOrLink.trim(),
      };

      const res = editingId
        ? await apiFetch(`/tpo/trainings/${editingId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiFetch('/tpo/trainings', {
            method: 'POST',
            body: JSON.stringify({ ...payload, status }),
          });

      if (!res.success) {
        setError(res.error?.message ?? 'Failed to save training program.');
        return;
      }

      setFeedback(editingId ? 'Training program updated.' : 'Training program created.');
      resetForm();
      await loadItems();
      onChanged?.();
    } finally {
      setSaving(false);
    }
  }

  async function runStatusAction(id: string, action: 'publish' | 'archive') {
    setError(null);
    setFeedback(null);
    const res = await apiFetch(`/tpo/trainings/${id}/${action}`, { method: 'POST' });
    if (!res.success) {
      setError(res.error?.message ?? `Failed to ${action} training.`);
      return;
    }
    setFeedback(`Training ${action}d.`);
    await loadItems();
    onChanged?.();
  }

  async function handleDelete(id: string) {
    setError(null);
    setFeedback(null);
    const res = await apiFetch(`/tpo/trainings/${id}`, { method: 'DELETE' });
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to delete training.');
      return;
    }
    setFeedback('Training deleted.');
    await loadItems();
    onChanged?.();
  }

  async function handleAddResource(programId: string) {
    const t = (resTitle[programId] ?? '').trim();
    const u = (resUrl[programId] ?? '').trim();
    if (!t || !u) return;

    setError(null);
    setFeedback(null);
    const res = await apiFetch(`/tpo/trainings/${programId}/resources`, {
      method: 'POST',
      body: JSON.stringify({ title: t, urlOrKey: u, resourceType: 'LINK' }),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to add training resource.');
      return;
    }
    setResTitle((prev) => ({ ...prev, [programId]: '' }));
    setResUrl((prev) => ({ ...prev, [programId]: '' }));
    setFeedback('Resource added.');
    await loadItems();
  }

  async function handleDeleteResource(programId: string, resId: string) {
    setError(null);
    const res = await apiFetch(`/tpo/trainings/${programId}/resources/${resId}`, {
      method: 'DELETE',
    });
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to remove resource.');
      return;
    }
    await loadItems();
  }

  if (!canManage) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        Your TPO account does not have <code>canManageTrainings</code> permission. Contact the
        Super Admin to enable Training &amp; Skill Development management.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Edit Training Program' : 'Create Training / Workshop / Seminar'}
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
              <label htmlFor="tr-title" className="block text-xs font-medium text-slate-700">
                Program Title
              </label>
              <input
                id="tr-title"
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="tr-cat" className="block text-xs font-medium text-slate-700">
                Category
              </label>
              <select
                id="tr-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as TrainingProgramItem['category'])}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="TECHNICAL">Technical</option>
                <option value="NON_TECHNICAL">Non-Technical</option>
                <option value="WORKSHOP">Workshop</option>
                <option value="SEMINAR">Seminar</option>
              </select>
            </div>

            <div>
              <label htmlFor="tr-speaker" className="block text-xs font-medium text-slate-700">
                Speaker / Trainer (Optional)
              </label>
              <input
                id="tr-speaker"
                type="text"
                value={speaker}
                onChange={(e) => setSpeaker(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="tr-venue" className="block text-xs font-medium text-slate-700">
                Venue or Session Link (Optional)
              </label>
              <input
                id="tr-venue"
                type="text"
                value={venueOrLink}
                onChange={(e) => setVenueOrLink(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tr-desc" className="block text-xs font-medium text-slate-700">
              Description (Optional)
            </label>
            <textarea
              id="tr-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {!editingId && (
            <div className="w-56">
              <label htmlFor="tr-status" className="block text-xs font-medium text-slate-700">
                Initial Status
              </label>
              <select
                id="tr-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'DRAFT' | 'PUBLISHED')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="PUBLISHED">Publish Immediately</option>
                <option value="DRAFT">Save as Draft</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : editingId ? 'Update Program' : 'Create Program'}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Manage Training Programs</h2>
        {loadingList ? (
          <p className="mt-4 text-sm text-slate-500">Loading training programs...</p>
        ) : items.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No training programs created yet.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {items.map((item) => (
              <div key={item.id} className="rounded-lg border border-slate-200 p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-slate-900">{item.title}</p>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {item.category}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {item.status}
                      </span>
                    </div>
                    {item.description && (
                      <p className="mt-1 line-clamp-1 text-xs text-slate-500">{item.description}</p>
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
                    {item.status !== 'PUBLISHED' && (
                      <button
                        type="button"
                        onClick={() => void runStatusAction(item.id, 'publish')}
                        className="rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                      >
                        Publish
                      </button>
                    )}
                    {item.status !== 'ARCHIVED' && (
                      <button
                        type="button"
                        onClick={() => void runStatusAction(item.id, 'archive')}
                        className="rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100"
                      >
                        Archive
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

                {/* Training Resources */}
                <div className="mt-3 border-t border-slate-100 pt-3">
                  <p className="text-xs font-medium text-slate-700">Resources</p>
                  {item.resources.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {item.resources.map((res) => (
                        <li
                          key={res.id}
                          className="flex items-center justify-between gap-2 text-xs text-slate-600"
                        >
                          <a
                            href={res.urlOrKey}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="truncate text-blue-700 underline"
                          >
                            {res.title}
                          </a>
                          <button
                            type="button"
                            onClick={() => void handleDeleteResource(item.id, res.id)}
                            className="shrink-0 text-red-600 hover:underline"
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-2 flex flex-wrap gap-2">
                    <input
                      type="text"
                      placeholder="Resource title"
                      value={resTitle[item.id] ?? ''}
                      onChange={(e) =>
                        setResTitle((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs"
                    />
                    <input
                      type="url"
                      placeholder="https://resource-url"
                      value={resUrl[item.id] ?? ''}
                      onChange={(e) =>
                        setResUrl((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => void handleAddResource(item.id)}
                      className="rounded border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Add Link
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
