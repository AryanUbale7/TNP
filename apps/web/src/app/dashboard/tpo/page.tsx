'use client';

import { TPO_PERMISSION_KEYS, type AuthUserDTO, type TpoPermissionKey, type TpoPermissions } from '@tnp/shared';
import { ArrowUpRight, BookOpen, ChevronRight, ClipboardList, GraduationCap, LogOut, Megaphone, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { TpoAnnouncementsManager } from '@/components/tpo/TpoAnnouncementsManager';
import { TpoHigherEdManager } from '@/components/tpo/TpoHigherEdManager';
import { TpoRulesManager } from '@/components/tpo/TpoRulesManager';
import { TpoStructureManager } from '@/components/tpo/TpoStructureManager';
import { TpoTrainingsManager } from '@/components/tpo/TpoTrainingsManager';
import { apiFetch } from '@/lib/api';
import styles from './TpoDashboard.module.css';

interface ModuleCount {
  allowed: boolean;
  published?: number;
  draft?: number;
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

const managementModules = [
  { key: 'announcements', label: 'Announcements', icon: Megaphone },
  { key: 'departmentStructure', label: 'Department Structure', icon: Users },
  { key: 'rules', label: 'Rules & Regulations', icon: ClipboardList },
  { key: 'trainings', label: 'Training & Skills', icon: BookOpen },
  { key: 'higherEd', label: 'Higher Education', icon: GraduationCap },
] as const;

type ModuleKey = keyof TpoOverviewData['modules'];
type WorkspaceView = ModuleKey | 'permissions';

const permissionLabels: Record<TpoPermissionKey, string> = {
  canManageAnnouncements: 'Announcements',
  canManageDrives: 'Placement Drives',
  canManageHistoricalRecords: 'Historical Placement Records',
  canManageGallery: 'Events Gallery',
  canManageTrainings: 'Training & Skills',
  canManageInternships: 'Internships / OJT',
  canManageAlumni: 'Alumni',
  canManageRules: 'Rules & Regulations',
  canManageDepartmentStructure: 'Department Structure',
  canManageHigherEd: 'Higher Education',
};

function TpoDashboardLayout({ children, signOut }: { children: ReactNode; signOut: () => Promise<void> }) {
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError('');
    try {
      await signOut();
    } catch {
      setSigningOut(false);
      setSignOutError('Could not sign out. Please try again.');
    }
  }

  return (
    <div className={`uni ${styles.dashboard}`}>
      <header className={styles.masthead}>
        <div className={`wrap ${styles.mastheadInner}`}>
          <Link href="/" className={styles.identity}>
            <Image src="/images/college-seal.webp" alt="" width={52} height={52} priority/>
            <span>
              <strong>Shree L. R. Tiwari College of Engineering</strong>
              <small>Training &amp; Placement Cell</small>
            </span>
          </Link>
          <nav className={styles.session} aria-label="TPO account">
            <Link href="/" className={styles.publicLink}>T&amp;P Website <ArrowUpRight aria-hidden="true"/></Link>
            <button type="button" className={styles.signOut} onClick={() => void handleSignOut()} disabled={signingOut}>
              <LogOut aria-hidden="true"/> {signingOut ? 'Signing out…' : 'Sign Out'}
            </button>
          </nav>
        </div>
      </header>
      <main>
        <div className={styles.titleBand}>
          <div className="wrap"><h1>TPO Dashboard</h1></div>
        </div>
        <div className={`wrap ${styles.content}`}>
          {signOutError && <p className={styles.error} role="alert">{signOutError}</p>}
          {children}
        </div>
      </main>
    </div>
  );
}

function ModuleNav({ overview, active, onSelect }: {
  overview: TpoOverviewData;
  active: WorkspaceView;
  onSelect: (view: WorkspaceView) => void;
}) {
  return (
    <nav className={styles.sidebar} aria-label="TPO management sections">
      <h2>Management</h2>
      <ul>
        {managementModules.map(({ key, label, icon: Icon }) => {
          const data = overview.modules[key];
          const summary = !data.allowed ? 'Restricted' : key === 'departmentStructure'
            ? `${data.active ?? 0} active · ${data.inactive ?? 0} inactive`
            : `${data.published ?? 0} published · ${data.draft ?? 0} draft`;
          return (
            <li key={key}>
              <button type="button" aria-pressed={active === key} aria-controls="tpo-work-area"
                onClick={() => onSelect(key)}>
                <Icon aria-hidden="true"/>
                <span><strong>{label}</strong><small>{summary}</small></span>
                <ChevronRight aria-hidden="true"/>
              </button>
            </li>
          );
        })}
        <li>
          <button type="button" aria-pressed={active === 'permissions'} aria-controls="tpo-work-area"
            onClick={() => onSelect('permissions')}>
            <ShieldCheck aria-hidden="true"/>
            <span><strong>Permissions</strong></span>
            <ChevronRight aria-hidden="true"/>
          </button>
        </li>
      </ul>
    </nav>
  );
}

function TpoDashboardContent({ user }: { user: AuthUserDTO }) {
  const [overview, setOverview] = useState<TpoOverviewData | null>(null);
  const [refreshing, setRefreshing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<WorkspaceView>('announcements');

  const loadOverview = useCallback(async () => {
    setRefreshing(true);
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
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void loadOverview(); }, [loadOverview]);

  if (!overview && refreshing) return <p className={styles.state} role="status">Loading TPO dashboard…</p>;

  const selected = managementModules.find(module => module.key === active);
  const permissions = overview?.permissions;

  return (
    <>
      <div className={styles.accountRow}>
        <span>{user.email}</span>
        <button type="button" className={styles.refresh} onClick={() => void loadOverview()} disabled={refreshing}>
          <RefreshCw aria-hidden="true"/> {refreshing ? 'Refreshing…' : 'Refresh Counts'}
        </button>
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {overview && permissions && (
        <div className={styles.workspace}>
          <ModuleNav overview={overview} active={active} onSelect={setActive}/>
          <div id="tpo-work-area" className={styles.workArea} role="region" aria-label={selected?.label ?? 'Permissions'}>
            {active === 'announcements' && <TpoAnnouncementsManager canManage={permissions.canManageAnnouncements} onChanged={loadOverview}/>}
            {active === 'departmentStructure' && <TpoStructureManager canManage={permissions.canManageDepartmentStructure} onChanged={loadOverview}/>}
            {active === 'rules' && <TpoRulesManager canManage={permissions.canManageRules} onChanged={loadOverview}/>}
            {active === 'trainings' && <TpoTrainingsManager canManage={permissions.canManageTrainings} onChanged={loadOverview}/>}
            {active === 'higherEd' && <TpoHigherEdManager canManage={permissions.canManageHigherEd} onChanged={loadOverview}/>}
            {active === 'permissions' && (
              <section className={styles.permissionsPanel}>
                <h2>Assigned TPO Permissions</h2>
                <p>Access is managed by the Super Admin.</p>
                <dl>
                  {TPO_PERMISSION_KEYS.map(key => (
                    <div key={key}>
                      <dt>{permissionLabels[key]}</dt>
                      <dd data-allowed={permissions[key]}>{permissions[key] ? 'Allowed' : 'Restricted'}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default function TpoDashboardPage() {
  return (
    <AuthGuard requiredRole="TPO" title="TPO Dashboard"
      renderLayout={(content, signOut) => <TpoDashboardLayout signOut={signOut}>{content}</TpoDashboardLayout>}>
      {user => <TpoDashboardContent user={user}/>}
    </AuthGuard>
  );
}
