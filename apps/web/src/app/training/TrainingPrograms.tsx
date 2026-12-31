'use client';

import Link from 'next/link';
import { Calendar, ExternalLink, MapPin, User } from 'lucide-react';
import { SectionHero } from '@/components/layout/SectionHero';
import { useCallback, useEffect, useState } from 'react';
import { AuthRequiredNotice } from '@/components/common/AuthRequiredNotice';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { apiFetch } from '@/lib/api';

type CategoryFilter = 'ALL' | 'TECHNICAL' | 'NON_TECHNICAL' | 'WORKSHOP' | 'SEMINAR';

interface TrainingResourceItem {
  id: string;
  title: string;
  urlOrKey: string;
  resourceType: 'LINK' | 'PDF' | 'SLIDE' | 'VIDEO_LINK';
}

interface TrainingItem {
  id: string;
  title: string;
  category: 'TECHNICAL' | 'NON_TECHNICAL' | 'WORKSHOP' | 'SEMINAR';
  description: string | null;
  speaker: string | null;
  venueOrLink: string | null;
  eventDate: string | null;
  resources: TrainingResourceItem[];
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const FILTER_OPTIONS: ReadonlyArray<{ value: CategoryFilter; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'TECHNICAL', label: 'Technical' },
  { value: 'NON_TECHNICAL', label: 'Non-Technical' },
  { value: 'WORKSHOP', label: 'Workshop' },
  { value: 'SEMINAR', label: 'Seminar' },
];

export function TrainingPrograms({section}: {section?: 'TECHNICAL' | 'NON_TECHNICAL'}) {
  const title = section === 'TECHNICAL' ? 'Technical Training'
    : section === 'NON_TECHNICAL' ? 'Non-Technical Training' : 'All Training Programs';
  const description = section === 'TECHNICAL' ? 'Programming, engineering and technical skill development.'
    : section === 'NON_TECHNICAL' ? 'Aptitude, communication and professional skills.'
    : 'Technical and non-technical training programs, workshops, seminars, and resources.';
  const photo = section === 'TECHNICAL' ? 'coding' : section === 'NON_TECHNICAL' ? 'seminar' : 'workstation';
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [items, setItems] = useState<TrainingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTrainings = useCallback(async (selected: CategoryFilter) => {
    setLoading(true);
    setError(null);
    setAuthRequired(false);

    try {
      const path =
        selected === 'ALL' ? '/trainings' : `/trainings?category=${encodeURIComponent(selected)}`;
      const res = await apiFetch<{ items: TrainingItem[] }>(path);

      if (!res.success) {
        if (res.error?.code === 'AUTH_REQUIRED_FOR_CONTENT') {
          setAuthRequired(true);
          return;
        }
        setError(res.error?.message ?? 'Unable to load training programs.');
        return;
      }

      setItems(res.data?.items ?? []);
    } catch {
      setError('Unable to reach training service.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTrainings(section ?? category);
  }, [section, category, loadTrainings]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="w-full flex-1">
        <SectionHero title={title} description={description} photo={photo}/>
        <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
          {section && <Link className="mt-4 inline-block text-sm font-semibold text-[#922F35] underline" href="/training">View all training programs</Link>}

          {!section && !authRequired && (
            <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Training category filters">
              {FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setCategory(opt.value)}
                  className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    category === opt.value
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
              Loading training programs...
            </div>
          ) : authRequired ? (
            <AuthRequiredNotice title={title} />
          ) : error ? (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
              {error}
            </div>
          ) : items.length === 0 ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
              No published training programs found for this category.
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">{item.title}</h2>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                      {item.category}
                    </span>
                  </div>

                  {item.description && (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500">
                    {item.speaker && (
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5" />
                        {item.speaker}
                      </span>
                    )}
                    {item.venueOrLink && (
                      <span className="inline-flex items-center gap-1 break-all">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        {isSafeHttpUrl(item.venueOrLink) ? (
                          <a
                            href={item.venueOrLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-700 underline"
                          >
                            Session Link
                          </a>
                        ) : (
                          item.venueOrLink
                        )}
                      </span>
                    )}
                    {item.eventDate && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(item.eventDate).toLocaleString()}
                      </span>
                    )}
                  </div>

                  {item.resources.length > 0 && (
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <p className="text-xs font-semibold text-slate-700">Resources</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {item.resources.map((res) =>
                          isSafeHttpUrl(res.urlOrKey) ? (
                            <a
                              key={res.id}
                              href={res.urlOrKey}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-slate-100"
                            >
                              {res.title}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : null
                        )}
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
