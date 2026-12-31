'use client';

import { ArrowRight, ArrowUpRight, BookOpen, BriefcaseBusiness, FileText, GraduationCap, LogOut, Megaphone, Users } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';
import {
  StudentProfileCard,
  type DepartmentOption,
  type StudentAccountDTO,
  type StudentProfileDTO,
} from '@/components/student/StudentProfileCard';
import { apiFetch } from '@/lib/api';
import styles from './StudentDashboard.module.css';

interface AnnouncementSummary {
  id: string;
  title: string;
  body: string;
  publishAt: string | null;
  createdAt: string;
}

const resourceLinks = [
  { href: '/placements', label: 'Placement Information', icon: BriefcaseBusiness },
  { href: '/training', label: 'Training & Skills', icon: BookOpen },
  { href: '/announcements', label: 'Announcements', icon: Megaphone },
  { href: '/higher-education', label: 'Higher Education', icon: GraduationCap },
  { href: '/department-structure', label: 'Department Structure', icon: Users },
  { href: '/rules', label: 'Rules & Regulations', icon: FileText },
];

const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

function StudentDashboardLayout({ children, signOut }: { children: ReactNode; signOut: () => Promise<void> }) {
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');

  async function handleSignOut() {
    setSigningOut(true);
    setError('');
    try {
      await signOut();
    } catch {
      setSigningOut(false);
      setError('Could not sign out. Please try again.');
    }
  }

  return (
    <div className={`uni ${styles.dashboard}`}>
      <header className={styles.masthead}>
        <div className={`wrap ${styles.headerInner}`}>
          <Link href="/" className={styles.identity}>
            <Image src="/images/college-seal.webp" alt="" width={52} height={52} priority/>
            <span>
              <strong>Shree L. R. Tiwari College of Engineering</strong>
              <small>Training &amp; Placement Cell</small>
            </span>
          </Link>
          <nav className={styles.sessionActions} aria-label="Student account">
            <Link href="/" className={styles.publicLink}>T&amp;P Website <ArrowUpRight aria-hidden="true"/></Link>
            <button type="button" onClick={() => void handleSignOut()} disabled={signingOut} className={styles.signOut}>
              <LogOut aria-hidden="true"/> {signingOut ? 'Signing out…' : 'Sign Out'}
            </button>
          </nav>
        </div>
      </header>
      <main>
        <div className={styles.titleBand}>
          <div className="wrap">
            <h1>Student Dashboard</h1>
          </div>
        </div>
        <div className={`wrap ${styles.content}`}>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {children}
        </div>
      </main>
    </div>
  );
}

function LatestAnnouncements({ items, unavailable }: { items: AnnouncementSummary[]; unavailable: boolean }) {
  return (
    <section className={styles.panel} aria-labelledby="student-announcements-title">
      <div className={styles.panelHeading}>
        <h2 id="student-announcements-title">Latest Announcements</h2>
        <Link href="/announcements" className={styles.viewAll}>View all <ArrowRight aria-hidden="true"/></Link>
      </div>
      {items.length ? (
        <ul className={styles.notices}>
          {items.map(item => {
            const published = item.publishAt ?? item.createdAt;
            const date = new Date(published);
            return (
              <li key={item.id}>
                <Link href={`/announcements/${item.id}`}>
                  <div className={styles.noticeText}>
                    <h3>{item.title}</h3>
                    <p>{item.body}</p>
                  </div>
                  <time dateTime={published}>{dateFormat.format(date)}</time>
                  <ArrowRight aria-hidden="true"/>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={styles.empty}>{unavailable ? 'Announcements could not be loaded.' : 'No active announcements.'}</p>
      )}
    </section>
  );
}

function StudentDashboardContent() {
  const [account, setAccount] = useState<StudentAccountDTO | null>(null);
  const [profile, setProfile] = useState<StudentProfileDTO | null>(null);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementSummary[]>([]);
  const [announcementsUnavailable, setAnnouncementsUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        const [profileRes, annRes] = await Promise.all([
          apiFetch<{
            account: StudentAccountDTO;
            profile: StudentProfileDTO;
            departments: DepartmentOption[];
          }>('/students/me/profile'),
          apiFetch<{ items: AnnouncementSummary[] }>('/announcements?limit=5').catch(() => null),
        ]);

        if (!active) return;
        if (!profileRes.success || !profileRes.data) {
          setError(profileRes.error?.message ?? 'Unable to load student profile.');
          return;
        }

        setAccount(profileRes.data.account);
        setProfile(profileRes.data.profile);
        setDepartments(profileRes.data.departments);
        if (annRes?.success && annRes.data) setAnnouncements(annRes.data.items);
        else setAnnouncementsUnavailable(true);
      } catch {
        if (active) setError('Unable to load dashboard data.');
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDashboard();
    return () => { active = false; };
  }, []);

  if (loading) return <p className={`${styles.panel} ${styles.empty}`} role="status">Loading your student dashboard…</p>;
  if (error || !account || !profile) return <p className={styles.error} role="alert">{error ?? 'Student profile unavailable.'}</p>;

  return (
    <div className={styles.workspace}>
      <StudentProfileCard account={account} profile={profile} departments={departments} onUpdated={setProfile}/>
      <div className={styles.activity}>
        <LatestAnnouncements items={announcements} unavailable={announcementsUnavailable}/>
        <nav className={styles.panel} aria-labelledby="student-resources-title">
          <div className={styles.panelHeading}><h2 id="student-resources-title">T&amp;P Resources</h2></div>
          <ul className={styles.resourceLinks}>
            {resourceLinks.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link href={href}>
                  <Icon aria-hidden="true"/>
                  <span>{label}</span>
                  <ArrowRight aria-hidden="true"/>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}

export default function StudentDashboardPage() {
  return (
    <AuthGuard requiredRole="STUDENT" title="Student Dashboard"
      renderLayout={(content, signOut) => <StudentDashboardLayout signOut={signOut}>{content}</StudentDashboardLayout>}>
      {() => <StudentDashboardContent/>}
    </AuthGuard>
  );
}
