'use client';

import { Megaphone, Pause, Play } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

export interface TickerAnnouncement {
  id: string;
  title: string;
  externalUrl: string | null;
  priority: number;
  publishAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export function AnnouncementTicker() {
  const [items, setItems] = useState<TickerAnnouncement[]>([]);
  const [paused, setPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let active = true;
    void apiFetch<{ items: TickerAnnouncement[] }>('/announcements/ticker')
      .then((res) => {
        if (active && res.success && res.data?.items) {
          setItems(res.data.items);
        }
      })
      .catch(() => {
        // Keep graceful empty state on transient error
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (paused || items.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused, items.length]);

  if (items.length === 0) {
    return (
      <div className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 text-xs text-slate-500 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700">
            <Megaphone className="h-3.5 w-3.5 text-blue-700" />
            Notices
          </span>
          <span>No active announcements at this time.</span>
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label="Latest T&P Announcements"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="border-b border-slate-200 bg-slate-50"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">
            <Megaphone className="h-3.5 w-3.5" />
            Updates
          </span>

          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-0.5">
            {items.map((item, idx) => {
              const isHighlighted = idx === activeIndex;
              return (
                <Link
                  key={item.id}
                  href={`/announcements/${item.id}`}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    isHighlighted
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <span className="max-w-[260px] truncate">{item.title}</span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {items.length > 1 && (
            <button
              type="button"
              aria-label={paused ? 'Resume announcement rotation' : 'Pause announcement rotation'}
              onClick={() => setPaused((p) => !p)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          )}
          <Link
            href="/announcements"
            className="hidden text-xs font-medium text-blue-700 hover:underline sm:inline"
          >
            View all
          </Link>
        </div>
      </div>
    </section>
  );
}
