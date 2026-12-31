'use client';

import { SectionHero } from '@/components/layout/SectionHero';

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

      <main className="w-full flex-1">
        <SectionHero title="Announcements" description="Official notices and updates published by the Training &amp; Placement Cell." photo="notes"/>
        <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
          {!authRequired && (
            <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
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
      </main>

      <Footer />
    </div>
  );
}
