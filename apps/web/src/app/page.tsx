import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  ExternalLink,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { AnnouncementTicker } from '@/components/announcements/AnnouncementTicker';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';

const PORTAL_AREAS = [
  {
    icon: Briefcase,
    title: 'Placement Drives (Informational)',
    description:
      'Company profiles, job descriptions, attachments, and drive schedules published by the T&P Cell.',
    status: 'Phase 3',
  },
  {
    icon: Award,
    title: 'Historical Placement Records & Gallery',
    description:
      'Year-wise and company-wise placement records, summary statistics, and campus drive photo gallery.',
    status: 'Phase 3',
  },
  {
    icon: BookOpen,
    title: 'Training & Skill Development',
    description:
      'Technical and non-technical workshops, seminars, and curated preparation resources.',
    status: 'Phase 3',
  },
  {
    icon: ExternalLink,
    title: 'External Assessment Platforms',
    description:
      'Direct access links and instructions for Krishna Platform (Online Aptitude) and Aryan Platform (Technical Programming).',
    status: 'Phase 3',
  },
  {
    icon: GraduationCap,
    title: 'Higher Education (LOR / NOR Coming Soon)',
    description:
      'Higher education guidance and resources. LOR and NOR workflows are marked Coming Soon pending college confirmation.',
    status: 'Phase 3',
  },
  {
    icon: Building2,
    title: 'Internships, Alumni, Rules & Structure',
    description:
      'Internship/OJT notices, alumni directory, official T&P rules & regulations, and department structure.',
    status: 'Phase 3',
  },
] as const;

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <AnnouncementTicker />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
                <ShieldCheck className="h-3.5 w-3.5 text-blue-700" />
                <span>[College Name Placeholder] · Official T&amp;P Portal</span>
              </div>

              <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-[2.6rem] lg:leading-tight">
                Training &amp; Placement Management Portal
              </h1>

              <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
                Centralized information hub for campus placement announcements, informational
                drive schedules, training workshops, external skill assessment links, and
                department guidelines.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/announcements"
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Browse Announcements
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
                >
                  Student Self-Registration
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Portal Structure Preview (Strictly Approved Scope, No Invented Stats) */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Portal Modules</h2>
              <p className="mt-1 text-sm text-slate-600">
                Organized around verified college T&amp;P information and role-based governance.
              </p>
            </div>
            <Link
              href="/announcements"
              className="text-sm font-medium text-blue-700 hover:underline"
            >
              View active announcements →
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PORTAL_AREAS.map((area) => {
              const Icon = area.icon;
              return (
                <div
                  key={area.title}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      {area.status}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-slate-900">{area.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {area.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
