'use client';

import { SectionHero } from '@/components/layout/SectionHero';

import { ArrowLeft, ExternalLink, Lock } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { apiFetch } from '@/lib/api';

interface AnnouncementDetail {
  id: string;
  title: string;
  body: string;
  externalUrl: string | null;
  priority: number;
  publishAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function AnnouncementDetailPage() {
  const params = useParams<{ id: string }>();
  const [item, setItem] = useState<AnnouncementDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const id = params?.id;
    if (!id) return;

    async function loadDetail() {
      setLoading(true);
      setError(null);
      setAuthRequired(false);

      try {
        const res = await apiFetch<{ item: AnnouncementDetail }>(`/announcements/${id}`);
        if (!active) return;

        if (!res.success) {
          if (res.error?.code === 'AUTH_REQUIRED_FOR_CONTENT') {
            setAuthRequired(true);
            return;
          }
          setError(res.error?.message ?? 'Announcement not found or expired.');
          return;
        }

        setItem(res.data?.item ?? null);
      } catch {
        if (active) setError('Unable to load announcement details.');
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDetail();
    return () => {
      active = false;
    };
  }, [params?.id]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="w-full flex-1">
        <SectionHero title={!authRequired && !error && item ? item.title : 'Announcement Details'} photo="notes"/>
        <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
          <Link
            href="/announcements"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Announcements
          </Link>

          {loading ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
              Loading announcement details...
            </div>
          ) : authRequired ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
              <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700">
                <Lock className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-lg font-semibold text-slate-900">
                Sign In Required to View Announcement Details
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                Please sign in with your portal account to read this announcement.
              </p>
              <Link
                href="/login"
                className="mt-6 inline-block rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
              >
                Sign In
              </Link>
            </div>
          ) : error || !item ? (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
              {error ?? 'Announcement not found.'}
            </div>
          ) : (
            <article className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>
                  Published: {new Date(item.publishAt ?? item.createdAt).toLocaleString()}
                </span>
                {item.expiresAt && (
                  <>
                    <span>·</span>
                    <span>Expires: {new Date(item.expiresAt).toLocaleString()}</span>
                  </>
                )}
              </div>

              <div className="mt-6 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {item.body}
              </div>

              {item.externalUrl && (
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <a
                    href={item.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Open Reference Link
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              )}
            </article>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
