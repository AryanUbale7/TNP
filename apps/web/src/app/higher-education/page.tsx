'use client';

import { SectionHero } from '@/components/layout/SectionHero';

import { ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AuthRequiredNotice } from '@/components/common/AuthRequiredNotice';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { apiFetch } from '@/lib/api';

interface HigherEdResourceItem {
  id: string;
  title: string;
  content: string | null;
  externalUrl: string | null;
  updatedAt: string;
}

interface Placeholders {
  lorStatus: string;
  norStatus: string;
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function formatStatusBadge(status: string): string {
  return status === 'COMING_SOON' ? 'Coming Soon' : status;
}

export default function HigherEducationPage() {
  const [items, setItems] = useState<HigherEdResourceItem[]>([]);
  const [placeholders, setPlaceholders] = useState<Placeholders>({
    lorStatus: 'COMING_SOON',
    norStatus: 'COMING_SOON',
  });
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await apiFetch<{
          items: HigherEdResourceItem[];
          placeholders: Placeholders;
        }>('/higher-education');
        if (!active) return;

        if (!res.success) {
          if (res.error?.code === 'AUTH_REQUIRED_FOR_CONTENT') {
            setAuthRequired(true);
            return;
          }
          setError(res.error?.message ?? 'Unable to load higher education information.');
          return;
        }

        setItems(res.data?.items ?? []);
        if (res.data?.placeholders) {
          setPlaceholders(res.data.placeholders);
        }
      } catch {
        if (active) setError('Unable to reach higher education service.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="w-full flex-1">
        <SectionHero title="Higher Education" description="Higher education guidance and resources published by the Training &amp; Placement Cell." photo="graduate"/>
        <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
          {loading ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
              Loading higher education information...
            </div>
          ) : authRequired ? (
            <AuthRequiredNotice title="Higher Education" />
          ) : error ? (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
              {error}
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {/* LOR & NOR Status Placeholders (No Forms / No Workflows) */}
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-900">LOR</h2>
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-0.5 text-xs font-medium text-amber-800">
                      {formatStatusBadge(placeholders.lorStatus)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    LOR support will be introduced after official college confirmation.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-900">NOR</h2>
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-0.5 text-xs font-medium text-amber-800">
                      {formatStatusBadge(placeholders.norStatus)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    NOR support will be introduced after official college confirmation.
                  </p>
                </div>
              </section>

              {/* Published Guidance & Resources */}
              {items.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
                  No higher education guidance resources have been published yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                      <h2 className="text-lg font-semibold text-slate-900">{item.title}</h2>
                      {item.content && (
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                          {item.content}
                        </p>
                      )}
                      {item.externalUrl && isSafeHttpUrl(item.externalUrl) && (
                        <a
                          href={item.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
                        >
                          Open Resource
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
