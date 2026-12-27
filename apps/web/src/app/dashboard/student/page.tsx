'use client';

import { ArrowRight, BookOpen, Briefcase, FileText, GraduationCap, Megaphone, Users } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';
import {
  StudentProfileCard,
  type DepartmentOption,
  type StudentAccountDTO,
  type StudentProfileDTO,
} from '@/components/student/StudentProfileCard';
import { apiFetch } from '@/lib/api';

interface AnnouncementSummary {
  id: string;
  title: string;
  body: string;
  publishAt: string | null;
  createdAt: string;
}

function StudentDashboardContent() {
  const [account, setAccount] = useState<StudentAccountDTO | null>(null);
  const [profile, setProfile] = useState<StudentProfileDTO | null>(null);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementSummary[]>([]);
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
          apiFetch<{ items: AnnouncementSummary[] }>('/announcements?limit=5'),
        ]);

        if (!active) return;

        if (!profileRes.success || !profileRes.data) {
          setError(profileRes.error?.message ?? 'Unable to load student profile.');
          return;
        }

        setAccount(profileRes.data.account);
        setProfile(profileRes.data.profile);
        setDepartments(profileRes.data.departments);

        if (annRes.success && annRes.data?.items) {
          setAnnouncements(annRes.data.items);
        }
      } catch {
        if (active) setError('Unable to load dashboard data.');
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        Loading your Student Dashboard...
      </div>
    );
  }

  if (error || !account || !profile) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error ?? 'Student profile unavailable.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <StudentProfileCard
        account={account}
        profile={profile}
        departments={departments}
        onUpdated={(nextProfile) => setProfile(nextProfile)}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Latest Announcements from Phase 2 APIs */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-blue-700" />
              <h2 className="text-base font-semibold text-slate-900">Latest Announcements</h2>
            </div>
            <Link
              href="/announcements"
              className="text-xs font-medium text-blue-700 hover:underline"
            >
              View all →
            </Link>
          </div>

          {announcements.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No active announcements at this time.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {announcements.map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                  <Link
                    href={`/announcements/${item.id}`}
                    className="group flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 group-hover:text-blue-700 group-hover:underline">
                        {item.title}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{item.body}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-400">
                      {new Date(item.publishAt ?? item.createdAt).toLocaleDateString()}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Important T&P Information & Quick Navigation */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">T&amp;P Quick Navigation</h2>
          <p className="mt-1 text-xs text-slate-500">
            Informational portal resources and upcoming modules.
          </p>

          <div className="mt-4 space-y-2.5">
            <Link
              href="/announcements"
              className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              <span className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-slate-600" />
                Announcements
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>

            <Link
              href="/department-structure"
              className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              <span className="flex items-center gap-2">
                <Users className="h-4 w-4 text-slate-600" />
                T&amp;P Department Structure
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>

            <Link
              href="/rules"
              className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              <span className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-slate-600" />
                Rules &amp; Regulations
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>

            <Link
              href="/training"
              className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              <span className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-slate-600" />
                Training &amp; Skill Development
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>

            <Link
              href="/higher-education"
              className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              <span className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-slate-600" />
                Higher Education (LOR / NOR)
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <Briefcase className="h-4 w-4 text-slate-500" />
                Placement Drives (Info Only)
              </span>
              <span className="rounded bg-white px-2 py-0.5 text-[10px] font-medium text-slate-500">
                Phase 5
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function StudentDashboardPage() {
  return (
    <AuthGuard requiredRole="STUDENT" title="Student Dashboard">
      {() => <StudentDashboardContent />}
    </AuthGuard>
  );
}
