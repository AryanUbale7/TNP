'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';

interface DepartmentMemberItem {
  id: string;
  fullName: string;
  designation: string;
  departmentLabel: string | null;
  email: string | null;
  phone: string | null;
  tierOrder: number;
  sortOrder: number;
  isActive: boolean;
}

export function TpoStructureManager({
  canManage,
  onChanged,
}: {
  canManage: boolean;
  onChanged?: () => void;
}) {
  const [items, setItems] = useState<DepartmentMemberItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [designation, setDesignation] = useState('');
  const [departmentLabel, setDepartmentLabel] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [tierOrder, setTierOrder] = useState('0');
  const [sortOrder, setSortOrder] = useState('0');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    if (!canManage) return;
    setLoadingList(true);
    setError(null);
    try {
      const res = await apiFetch<{ items: DepartmentMemberItem[] }>('/tpo/department-structure');
      if (!res.success) {
        setError(res.error?.message ?? 'Unable to load department structure.');
        return;
      }
      setItems(res.data?.items ?? []);
    } catch {
      setError('Unable to reach department structure service.');
    } finally {
      setLoadingList(false);
    }
  }, [canManage]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  function resetForm() {
    setEditingId(null);
    setFullName('');
    setDesignation('');
    setDepartmentLabel('');
    setEmail('');
    setPhone('');
    setTierOrder('0');
    setSortOrder('0');
  }

  function startEdit(item: DepartmentMemberItem) {
    setEditingId(item.id);
    setFullName(item.fullName);
    setDesignation(item.designation);
    setDepartmentLabel(item.departmentLabel ?? '');
    setEmail(item.email ?? '');
    setPhone(item.phone ?? '');
    setTierOrder(String(item.tierOrder));
    setSortOrder(String(item.sortOrder));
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
        fullName: fullName.trim(),
        designation: designation.trim(),
        departmentLabel: departmentLabel.trim(),
        email: email.trim(),
        phone: phone.trim(),
        tierOrder: Number(tierOrder) || 0,
        sortOrder: Number(sortOrder) || 0,
      };

      const res = editingId
        ? await apiFetch(`/tpo/department-structure/${editingId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiFetch('/tpo/department-structure', {
            method: 'POST',
            body: JSON.stringify({ ...payload, isActive: true }),
          });

      if (!res.success) {
        setError(res.error?.message ?? 'Failed to save member.');
        return;
      }

      setFeedback(editingId ? 'Member updated.' : 'Member added.');
      resetForm();
      await loadItems();
      onChanged?.();
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(item: DepartmentMemberItem) {
    setError(null);
    setFeedback(null);
    const res = await apiFetch(`/tpo/department-structure/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to update member status.');
      return;
    }
    setFeedback(item.isActive ? 'Member deactivated.' : 'Member activated.');
    await loadItems();
    onChanged?.();
  }

  async function handleDelete(id: string) {
    setError(null);
    setFeedback(null);
    const res = await apiFetch(`/tpo/department-structure/${id}`, { method: 'DELETE' });
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to delete member.');
      return;
    }
    setFeedback('Member deleted.');
    await loadItems();
    onChanged?.();
  }

  if (!canManage) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        Your TPO account does not have <code>canManageDepartmentStructure</code> permission.
        Contact the Super Admin to enable this module.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Edit Department Member' : 'Add T&P Department Member'}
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
              <label htmlFor="str-name" className="block text-xs font-medium text-slate-700">
                Full Name
              </label>
              <input
                id="str-name"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="str-desig" className="block text-xs font-medium text-slate-700">
                Designation
              </label>
              <input
                id="str-desig"
                type="text"
                required
                minLength={2}
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="str-dept" className="block text-xs font-medium text-slate-700">
                Department Label (Optional)
              </label>
              <input
                id="str-dept"
                type="text"
                value={departmentLabel}
                onChange={(e) => setDepartmentLabel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="str-email" className="block text-xs font-medium text-slate-700">
                Official Email (Optional)
              </label>
              <input
                id="str-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="str-phone" className="block text-xs font-medium text-slate-700">
                Phone (Optional)
              </label>
              <input
                id="str-phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="str-tier" className="block text-xs font-medium text-slate-700">
                  Tier Order
                </label>
                <input
                  id="str-tier"
                  type="number"
                  min={0}
                  max={100}
                  value={tierOrder}
                  onChange={(e) => setTierOrder(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="str-sort" className="block text-xs font-medium text-slate-700">
                  Sort Order
                </label>
                <input
                  id="str-sort"
                  type="number"
                  min={0}
                  max={1000}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : editingId ? 'Update Member' : 'Add Member'}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Department Members</h2>
        {loadingList ? (
          <p className="mt-4 text-sm text-slate-500">Loading department members...</p>
        ) : items.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No department members added yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-slate-900">{item.fullName}</p>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {item.designation}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                        item.isActive
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {item.isActive ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </div>
                  <p className="mt-1 break-all text-xs text-slate-500">
                    {[item.departmentLabel, item.email, item.phone].filter(Boolean).join(' · ') ||
                      'No optional contact details'}
                  </p>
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
                    onClick={() => void toggleActive(item)}
                    className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {item.isActive ? 'Deactivate' : 'Activate'}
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
