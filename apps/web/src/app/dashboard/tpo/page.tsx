'use client';

import { TPO_PERMISSION_KEYS, type AuthUserDTO, type TpoPermissions } from '@tnp/shared';
import { useCallback, useEffect, useState } from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { TpoAnnouncementsManager } from '@/components/tpo/TpoAnnouncementsManager';
import { TpoHigherEdManager } from '@/components/tpo/TpoHigherEdManager';
import { TpoRulesManager } from '@/components/tpo/TpoRulesManager';
import { TpoStructureManager } from '@/components/tpo/TpoStructureManager';
import { TpoTrainingsManager } from '@/components/tpo/TpoTrainingsManager';
import { apiFetch } from '@/lib/api';

type TpoTab = 'announcements' | 'structure' | 'rules' | 'trainings' | 'higherEd' | 'permissions';

interface ModuleCount {
  allowed: boolean;
  published?: number;
  draft?: number;
  archived?: number;
  active?: number;
  inactive?: number;
}

interface TpoOverviewData {
  permissions: TpoPermissions;
  modules: {
    announcements: ModuleCount;
    departmentStructure: ModuleCount;
    rules: ModuleCount;
    trainings: ModuleCount;
    higherEd: ModuleCount;
  };
}

function OverviewCard({
  title,
  moduleData,
  summaryText,
  active,
  onSelect,
}: {
  title: string;
  moduleData: ModuleCount;
  summaryText: string;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`rounded-xl border p-4 text-left transition-colors ${
        active
          ? 'border-slate-900 bg-slate-900 text-white'
          : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide opacity-80">{title}</p>
        {!moduleData.allowed && (
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
              active ? 'bg-amber-400 text-slate-950' : 'bg-amber-100 text-amber-800'
            }`}
          >
            Restricted
          </span>
        )}
      </div>
      <p className="mt-2 text-sm font-semibold">
        {moduleData.allowed ? summaryText : 'Disabled by Super Admin'}
      </p>
    </button>
  );
}

function TpoDashboardContent({ user }: { user: AuthUserDTO }) {
  const [overview, setOverview] = useState<TpoOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TpoTab>('announcements');

  const loadOverview = useCallback(async () => {
    try {
      const res = await apiFetch<TpoOverviewData>('/tpo/overview');
      if (!res.success || !res.data) {
        setError(res.error?.message ?? 'Unable to load TPO overview.');
        return;
      }
      setOverview(res.data);
      setError(null);
    } catch {
      setError('Unable to reach TPO overview service.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        Loading TPO Dashboard...
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error ?? 'TPO overview unavailable.'}
      </div>
    );
  }

  const { permissions, modules } = overview;

  return (
    <div className="space-y-6">
      {/* TPO Account Summary */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">TPO Operational Workspace</h2>
            <p className="break-all text-xs text-slate-500">
              Account: <span className="font-medium text-slate-700">{user.email}</span> · Status:{' '}
              <span className="font-medium text-emerald-700">{user.status}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadOverview()}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Refresh Counts
          </button>
        </div>
      </section>

      {/* Permission-Aware Operational Overview Cards */}
      <section aria-label="Operational Overview" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <OverviewCard
          title="Announcements"
          moduleData={modules.announcements}
          summaryText={`${modules.announcements.published ?? 0} Published · ${modules.announcements.draft ?? 0} Draft`}
          active={activeTab === 'announcements'}
          onSelect={() => setActiveTab('announcements')}
        />
        <OverviewCard
          title="Structure"
          moduleData={modules.departmentStructure}
          summaryText={`${modules.departmentStructure.active ?? 0} Active · ${modules.departmentStructure.inactive ?? 0} Inactive`}
          active={activeTab === 'structure'}
          onSelect={() => setActiveTab('structure')}
        />
        <OverviewCard
          title="Rules"
          moduleData={modules.rules}
          summaryText={`${modules.rules.published ?? 0} Published · ${modules.rules.draft ?? 0} Draft`}
          active={activeTab === 'rules'}
          onSelect={() => setActiveTab('rules')}
        />
        <OverviewCard
          title="Trainings"
          moduleData={modules.trainings}
          summaryText={`${modules.trainings.published ?? 0} Published · ${modules.trainings.draft ?? 0} Draft`}
          active={activeTab === 'trainings'}
          onSelect={() => setActiveTab('trainings')}
        />
        <OverviewCard
          title="Higher Ed"
          moduleData={modules.higherEd}
          summaryText={`${modules.higherEd.published ?? 0} Published · ${modules.higherEd.draft ?? 0} Draft`}
          active={activeTab === 'higherEd'}
          onSelect={() => setActiveTab('higherEd')}
        />
      </section>

      {/* Responsive Quick Navigation Tabs */}
      <nav aria-label="TPO Management Sections" className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            { id: 'announcements', label: 'Announcements', allowed: permissions.canManageAnnouncements },
            { id: 'structure', label: 'Department Structure', allowed: permissions.canManageDepartmentStructure },
            { id: 'rules', label: 'Rules & Regulations', allowed: permissions.canManageRules },
            { id: 'trainings', label: 'Trainings', allowed: permissions.canManageTrainings },
            { id: 'higherEd', label: 'Higher Education', allowed: permissions.canManageHigherEd },
            { id: 'permissions', label: 'Permissions', allowed: true },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tab.label}
            {!tab.allowed ? ' (Restricted)' : ''}
          </button>
        ))}
      </nav>

      {/* Active Management Section */}
      {activeTab === 'announcements' && (
        <TpoAnnouncementsManager canManage={permissions.canManageAnnouncements} />
      )}

      {activeTab === 'structure' && (
        <TpoStructureManager
          canManage={permissions.canManageDepartmentStructure}
          onChanged={() => void loadOverview()}
        />
      )}

      {activeTab === 'rules' && (
        <TpoRulesManager
          canManage={permissions.canManageRules}
          onChanged={() => void loadOverview()}
        />
      )}

      {activeTab === 'trainings' && (
        <TpoTrainingsManager
          canManage={permissions.canManageTrainings}
          onChanged={() => void loadOverview()}
        />
      )}

      {activeTab === 'higherEd' && (
        <TpoHigherEdManager
          canManage={permissions.canManageHigherEd}
          onChanged={() => void loadOverview()}
        />
      )}

      {activeTab === 'permissions' && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Assigned TPO Permissions</h2>
          <p className="mt-1 text-xs text-slate-500">
            Managed by Super Admin. Phase 5+ modules (drives, historical records, gallery,
            internships, alumni) will be activated in subsequent phases.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {TPO_PERMISSION_KEYS.map((key) => (
              <div
                key={key}
                className="flex items-center justify-between rounded border border-slate-200 px-3 py-2 text-xs"
              >
                <span className="font-mono text-slate-700">{key}</span>
                <span
                  className={
                    permissions[key]
                      ? 'font-medium text-emerald-700'
                      : 'font-medium text-amber-700'
                  }
                >
                  {permissions[key] ? 'Allowed' : 'Restricted'}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function TpoDashboardPage() {
  return (
    <AuthGuard requiredRole="TPO" title="TPO Dashboard">
      {(user) => <TpoDashboardContent user={user} />}
    </AuthGuard>
  );
}
