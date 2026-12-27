'use client';

import { Lock, Search } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { apiFetch } from '@/lib/api';

interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  externalUrl: string | null;
  priority: number;
  publishAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export default function AnnouncementsListPage() {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnnouncements = useCallback(async (query?: string) => {
    setLoading(true);
    setError(null);
    setAuthRequired(false);

    try {
      const qs = new URLSearchParams({ page: '1', limit: '20' });
      if (query) qs.set('search', query);

      const res = await apiFetch<{ items: AnnouncementItem[] }>(
        `/announcements?${qs.toString()}`
      );

      if (!res.success) {
        if (res.error?.code === 'AUTH_REQUIRED_FOR_CONTENT') {
          setAuthRequired(true);
          return;
        }
        setError(res.error?.message ?? 'Unable to load announcements.');
        return;
      }

      setItems(res.data?.items ?? []);
    } catch {
      setError('Unable to reach announcements service.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnnouncements();
  }, [loadAnnouncements]);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    void loadAnnouncements(search.trim());
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Announcements</h1>
            <p className="mt-1 text-sm text-slate-600">
              Official notices and updates published by the Training &amp; Placement Cell.
            </p>
          </div>

          {!authRequired && (
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search notices..."
                  className="rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Search
              </button>
            </form>
          )}
        </div>

        {loading ? (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
            Loading announcements...
          </div>
        ) : authRequired ? (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700">
              <Lock className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              Sign In Required to View Full Announcements
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Detailed announcements are currently configured for authenticated portal users
              (pending college public-visibility confirmation).
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/login"
                className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Student Self-Registration
              </Link>
            </div>
          </div>
        ) : error ? (
          <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            No active announcements match your criteria.
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {items.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-colors hover:border-slate-300"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-slate-900">
                    <Link href={`/announcements/${item.id}`} className="hover:underline">
                      {item.title}
                    </Link>
                  </h2>
                  <span className="text-xs text-slate-500">
                    Published:{' '}
                    {new Date(item.publishAt ?? item.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                  {item.body}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <Link
                    href={`/announcements/${item.id}`}
                    className="font-medium text-blue-700 hover:underline"
                  >
                    Read full notice →
                  </Link>
                  {item.expiresAt && (
                    <span className="text-slate-400">
                      Valid until {new Date(item.expiresAt).toLocaleString()}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
