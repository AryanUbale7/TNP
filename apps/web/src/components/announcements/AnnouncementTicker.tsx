'use client';

import { ArrowRight, Megaphone, Pause, Play } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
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

const FRESH_HOURS = 72;
const REFRESH_MS = 60_000;
const SPEED = 40; // CSS pixels per second

function freshUntil(item: TickerAnnouncement) {
  return item.publishAt ? Date.parse(item.publishAt) + FRESH_HOURS * 3600000 : 0;
}

export function AnnouncementTicker() {
  const [items, setItems] = useState<TickerAnnouncement[]>([]);
  const [message, setMessage] = useState('Loading announcements…');
  const [now, setNow] = useState(0);
  const [paused, setPaused] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const sequence = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [copies, setCopies] = useState(1);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setPaused(media.matches);
    syncMotion();
    media.addEventListener('change', syncMotion);

    const controller = new AbortController();
    let fetching = false;
    let lastRequest = 0;
    let timer: number;
    async function refresh() {
      if (document.hidden || fetching || Date.now() - lastRequest < REFRESH_MS) return;
      lastRequest = Date.now();
      fetching = true;
      try {
        const result = await apiFetch<{ items: TickerAnnouncement[] }>(
          '/announcements/ticker', { signal: controller.signal, cache: 'no-store' }
        );
        if (controller.signal.aborted) return;
        if (!result.success || !result.data?.items) throw new Error();
        setNow(Date.now());
        setItems(result.data.items);
        setMessage('No active announcements at this time.');
      } catch {
        if (!controller.signal.aborted) {
          setItems([]);
          setMessage('Updates unavailable.');
        }
      } finally {
        fetching = false;
        if (!controller.signal.aborted) timer = window.setTimeout(refresh, REFRESH_MS);
      }
    }
    void refresh();
    function onVisible() {
      if (document.hidden) return;
      setNow(Date.now());
      if (Date.now() - lastRequest >= REFRESH_MS) {
        window.clearTimeout(timer);
        void refresh();
      }
    }
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      media.removeEventListener('change', syncMotion);
    };
  }, []);

  // A badge or notice may expire between requests.
  useEffect(() => {
    const deadlines = items.flatMap(item => [
      freshUntil(item), Date.parse(item.expiresAt ?? ''), Date.parse(item.publishAt ?? '')
    ]).filter(time => time > now);
    const next = Math.min(...deadlines);
    if (!Number.isFinite(next)) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(REFRESH_MS, Math.max(0, next - Date.now())));
    return () => window.clearTimeout(timer);
  }, [items, now]);

  const active = items.filter(item =>
    (!item.publishAt || Date.parse(item.publishAt) <= now) &&
    (!item.expiresAt || Date.parse(item.expiresAt) > now)
  );

  // Measure one exact cycle, including separators, after font and viewport changes.
  useEffect(() => {
    const track = sequence.current;
    const frame = viewport.current;
    if (!track || !frame) return;
    const observer = new ResizeObserver(() => {
      const length = track.getBoundingClientRect().width;
      if (!length) return;
      setWidth(length);
      setCopies(1 + Math.ceil(frame.clientWidth / length));
    });
    observer.observe(track);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [active.length]);

  return (
    <section className="notice" aria-label="Latest announcements" data-stopped={paused}>
      <div className="wrap">
        <h2><Megaphone aria-hidden="true"/><span>Latest Updates</span></h2>
        <div className="notice-window" ref={viewport}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.scrollLeft = 0;
          }}>
          {!active.length ? <span role="status">{message}</span> : (
            <div className="notice-track" style={{ '--period': width / SPEED + 's', '--distance': -width + 'px' } as React.CSSProperties}>
              {Array.from({length: copies}, (_, i) => (
                <div key={i} ref={i === 0 ? sequence : undefined} className="notice-set"
                  aria-hidden={i > 0 || undefined}>
                  {active.map(item => (
                    <Link key={item.id} href={'/announcements/' + item.id} prefetch={false}
                      tabIndex={i ? -1 : undefined} onMouseDown={event => event.preventDefault()}>
                      {item.title}
                      {now < freshUntil(item) && <small>NEW</small>}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
        {active.length > 0 && (
          <button type="button" className="notice-control"
            aria-label={paused ? 'Resume announcement scrolling' : 'Pause announcement scrolling'}
            onClick={() => {
              if (viewport.current) viewport.current.scrollLeft = 0;
              setPaused(value => !value);
            }}>
            {paused ? <Play/> : <Pause/>}
          </button>
        )}
        <Link href="/announcements" className="notice-all">View All <ArrowRight/></Link>
      </div>
    </section>
  );
}
