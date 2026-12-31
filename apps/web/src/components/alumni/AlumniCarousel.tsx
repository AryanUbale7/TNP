'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AlumniCard } from './AlumniCard';
import type { AlumniProfile } from './profiles';
import styles from './alumni.module.css';

export function AlumniCarousel({ profiles }: { profiles: AlumniProfile[] }) {
  const rail = useRef<HTMLDivElement>(null);
  const [first, setFirst] = useState(0);
  const [visible, setVisible] = useState(1);
  const last = Math.max(0, profiles.length - visible);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    function update() {
      if (!el) return;
      const count = Number(getComputedStyle(el).getPropertyValue('--cards')) || 1;
      setVisible(count);
      const max = Math.max(0, profiles.length - count);
      const distance = el.scrollWidth - el.clientWidth;
      setFirst(distance ? Math.round(max * el.scrollLeft / distance) : 0);
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', update);
    };
  }, [profiles.length]);

  function go(index: number) {
    const el = rail.current;
    if (!el || !last) return;
    el.scrollTo({ left: (el.scrollWidth - el.clientWidth) * Math.max(0, Math.min(last, index)) / last });
  }

  return <div className={styles.carousel} role="group" aria-roledescription="carousel" aria-label="Alumni profiles">
    <div className={styles.rail} ref={rail} tabIndex={0} role="group" aria-label="Profiles, use left and right arrows"
      onKeyDown={event => {
        const targets: Record<string, number> = { ArrowLeft: first - 1, ArrowRight: first + 1, Home: 0, End: last };
        if (event.key in targets) {
          event.preventDefault();
          go(targets[event.key]);
        }
      }}>
      {profiles.map((profile,index) => <AlumniCard key={profile.id} profile={profile} index={index}/>)}
    </div>
    {last > 0 && <div className={styles.controls}>
      <button aria-label="Previous profile" aria-disabled={first === 0} onClick={() => go(first - 1)}><ArrowLeft/></button>
      <div className={styles.dots}>
        {Array.from({length: last + 1}, (_, i) =>
          <button key={i} aria-label={'Show profiles starting at ' + (i + 1)}
            aria-current={first === i ? 'true' : undefined} onClick={() => go(i)}/>)}
      </div>
      <button aria-label="Next profile" aria-disabled={first === last} onClick={() => go(first + 1)}><ArrowRight/></button>
      <span className="sr-only" aria-live="polite">Showing {first + 1} to {first + visible} of {profiles.length}</span>
    </div>}
  </div>;
}
