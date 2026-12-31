'use client';

import Image from 'next/image';
import { useRef } from 'react';
import logos from './recruiters.json';
import styles from './Recruiters.module.css';

export function Recruiters() {
  const track = useRef<HTMLDivElement>(null);
  const touch = useRef(0);

  function shift(pixels: number) {
    const row = track.current;
    if (!row) return;
    const animation = row.getAnimations()[0];
    if (!animation) {
      row.parentElement?.scrollBy({ left: pixels });
      return;
    }
    // Keep manual movement on the same timeline as the continuous loop.
    const duration = Number(animation.effect?.getTiming().duration);
    const delta = pixels * duration / (row.offsetWidth / 2);
    animation.currentTime = (Number(animation.currentTime) + delta + duration) % duration;
  }


  return (
    <section className={`wrap ${styles.band}`} aria-label="Our recruiters" aria-roledescription="carousel">
      <header>
        <h2>Our Recruiters</h2>
      </header>
      <div className={styles.window} role="group" aria-label="Company logos"
        onTouchStart={event => { touch.current = event.touches[0].clientX; }}
        onTouchMove={event => {
          const x = event.touches[0].clientX;
          if (track.current?.getAnimations().length) shift(touch.current - x);
          touch.current = x;
        }}>
        <div ref={track} className={styles.track}
          style={{ animationDuration: `${logos.length * 3}s` }}>
          {[false, true].map(copy => logos.map(([file, name]) => (
            <div key={`${copy}-${file}`} aria-hidden={copy}>
              <Image src={`/recruiters/${file}.webp`} alt={copy ? '' : name}
                width={130} height={54} unoptimized draggable={false} />
            </div>
          )))}
        </div>
      </div>
    </section>
  );
}
