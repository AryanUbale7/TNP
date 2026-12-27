'use client';

import { FileText } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AuthRequiredNotice } from '@/components/common/AuthRequiredNotice';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { apiFetch } from '@/lib/api';

interface RuleDocumentItem {
  id: string;
  title: string;
  category: string;
  content: string | null;
  effectiveDate: string | null;
  sortOrder: number;
  updatedAt: string;
}

export default function RulesPage() {
  const [items, setItems] = useState<RuleDocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await apiFetch<{ items: RuleDocumentItem[] }>('/rules');
        if (!active) return;
        if (!res.success) {
          if (res.error?.code === 'AUTH_REQUIRED_FOR_CONTENT') {
            setAuthRequired(true);
            return;
          }
          setError(res.error?.message ?? 'Unable to load rules and regulations.');
          return;
        }
        setItems(res.data?.items ?? []);
      } catch {
        if (active) setError('Unable to reach rules service.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const grouped = useMemo(() => {
    const map = new Map<string, RuleDocumentItem[]>();
    for (const rule of items) {
      const cat = rule.category || 'General';
      const list = map.get(cat) ?? [];
      list.push(rule);
      map.set(cat, list);
    }
    return Array.from(map.entries());
  }, [items]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="flex items-center gap-2.5">
          <FileText className="h-5 w-5 text-blue-700" />
          <h1 className="text-2xl font-bold text-slate-900">Rules &amp; Regulations</h1>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          Published Training &amp; Placement policies and student guidelines.
        </p>

        {loading ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
            Loading rules and regulations...
          </div>
        ) : authRequired ? (
          <AuthRequiredNotice title="Rules & Regulations" />
        ) : error ? (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}
          </div>
        ) : grouped.length === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            No rules or regulations have been published yet.
          </div>
        ) : (
          <div className="mt-6 space-y-8">
            {grouped.map(([category, rules]) => (
              <section key={category}>
                <h2 className="text-base font-semibold text-slate-900">{category}</h2>
                <div className="mt-3 space-y-3">
                  {rules.map((rule) => (
                    <article
                      key={rule.id}
                      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-slate-900">{rule.title}</h3>
                        {rule.effectiveDate && (
                          <span className="text-xs text-slate-500">
                            Effective: {new Date(rule.effectiveDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      {rule.content && (
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                          {rule.content}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
