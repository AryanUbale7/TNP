'use client';

import { SectionHero } from '@/components/layout/SectionHero';

import { Mail, Phone } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AuthRequiredNotice } from '@/components/common/AuthRequiredNotice';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { apiFetch } from '@/lib/api';

interface DepartmentMember {
  id: string;
  fullName: string;
  designation: string;
  departmentLabel: string | null;
  email: string | null;
  phone: string | null;
  tierOrder: number;
  sortOrder: number;
}

export default function DepartmentStructurePage() {
  const [items, setItems] = useState<DepartmentMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await apiFetch<{ items: DepartmentMember[] }>('/department-structure');
        if (!active) return;
        if (!res.success) {
          if (res.error?.code === 'AUTH_REQUIRED_FOR_CONTENT') {
            setAuthRequired(true);
            return;
          }
          setError(res.error?.message ?? 'Unable to load department structure.');
          return;
        }
        setItems(res.data?.items ?? []);
      } catch {
        if (active) setError('Unable to reach department structure service.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const groupedByTier = useMemo(() => {
    const map = new Map<number, DepartmentMember[]>();
    const sorted = [...items].sort((a, b) =>
      a.tierOrder !== b.tierOrder ? a.tierOrder - b.tierOrder : a.sortOrder - b.sortOrder
    );
    for (const member of sorted) {
      const list = map.get(member.tierOrder) ?? [];
      list.push(member);
      map.set(member.tierOrder, list);
    }
    return Array.from(map.entries());
  }, [items]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="w-full flex-1">
        <SectionHero title="T&amp;P Department Structure" description="Official Training &amp; Placement Cell team directory managed by the T&amp;P office." photo="interview"/>
        <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
          {loading ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
              Loading department structure...
            </div>
          ) : authRequired ? (
            <AuthRequiredNotice title="T&P Department Structure" />
          ) : error ? (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
              {error}
            </div>
          ) : groupedByTier.length === 0 ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
              No department structure entries have been published yet.
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {groupedByTier.map(([tier, members]) => (
                <section key={tier} className="space-y-3">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {members.map((member) => (
                      <article
                        key={member.id}
                        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                          {member.designation}
                        </p>
                        <h2 className="mt-1 text-base font-semibold text-slate-900">
                          {member.fullName}
                        </h2>
                        {member.departmentLabel && (
                          <p className="mt-0.5 text-xs text-slate-500">{member.departmentLabel}</p>
                        )}

                        {(member.email || member.phone) && (
                          <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">
                            {member.email && (
                              <p className="flex items-center gap-1.5 break-all">
                                <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                <span>{member.email}</span>
                              </p>
                            )}
                            {member.phone && (
                              <p className="flex items-center gap-1.5">
                                <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                <span>{member.phone}</span>
                              </p>
                            )}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
