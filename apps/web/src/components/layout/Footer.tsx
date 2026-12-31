'use client';

import type { AuthUserDTO } from '@tnp/shared';
import { ArrowUp, ArrowUpRight, Globe, Mail, MapPin, Phone } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '@/lib/api';
import styles from './Footer.module.css';

const groups = [
  {
    title: 'Department',
    links: [
      ['/about', 'About Department'],
      ['/department-structure', 'Department Structure'],
      ['/announcements', 'Announcements'],
      ['/rules', 'Rules & Regulations'],
    ],
  },
  {
    title: 'Career Resources',
    links: [
      ['/placements', 'Campus Placements'],
      ['/training', 'Training & Skill Development'],
      ['/internships', 'Internship / OJT'],
      ['/higher-education', 'Higher Education'],
      ['/alumni', 'Alumni & Gallery'],
    ],
  },
] as const;

function backToTop() {
  document.querySelector<HTMLElement>('header a')?.focus({ preventScroll: true });
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
}

export function Footer() {
  const footer = useRef<HTMLElement>(null);
  const [dashboard, setDashboard] = useState<string>();
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    setYear(new Date().getFullYear());
    if (!footer.current) return;
    const controller = new AbortController();
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void apiFetch<{user: AuthUserDTO}>('/auth/me', { signal: controller.signal })
        .then(result => {
          if (result.success && result.data?.user) setDashboard(result.data.user.dashboardPath);
        })
        .catch(() => { /* Guest links remain available. */ });
    }, { rootMargin: '180px' });
    observer.observe(footer.current);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, []);

  return (
    <footer ref={footer} className={'uni ' + styles.footer}>
      <div className={`wrap ${styles.directory}`}>
        <section className={styles.contact} aria-label="College and contact details">
          <div className={styles.brand}>
            <div className={styles.logos} aria-hidden="true">
              <Image src="/images/college-seal.webp" alt="" width={84} height={84} unoptimized/>
              <Image src="/images/logo.webp" alt="" width={84} height={84} unoptimized/>
            </div>
            <p>Shree L. R. Tiwari College of Engineering</p>
            <h2>Training &amp; Placement Cell</h2>
          </div>
          <address>
            <a href="https://slrtce.in/contact"><MapPin aria-hidden="true"/>Shree L. R. Tiwari Educational Campus, Mira Road East, Thane – 401 107</a>
            <p>Director, Training &amp; Placement</p>
            <a href="mailto:sushant.gandhi@slrtce.in"><Mail aria-hidden="true"/>sushant.gandhi@slrtce.in</a>
            <a href="tel:+919773140028"><Phone aria-hidden="true"/>+91 97731 40028</a>
            <a href="https://slrtce.in/"><Globe aria-hidden="true"/>College website <ArrowUpRight aria-hidden="true"/></a>
          </address>
        </section>
        <div className={styles.columns}>
          {groups.map(({title,links}) => (
            <nav key={title} aria-label={title}>
              <h2>{title}</h2>
              <ul>{links.map(([href,label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
            </nav>
          ))}
          <nav aria-label="Student Portal">
            <h2>Student Portal</h2>
            <ul>
              <li>
                <Link className={styles.portalLink} href={dashboard ?? '/login'}>
                  {dashboard ? 'Dashboard' : 'Student Login'} <ArrowUpRight aria-hidden="true"/>
                </Link>
              </li>
              {!dashboard && <li><Link href="/register">Student Registration</Link></li>}
              <li><Link href="/test-your-skills">Test Your Skills <small>Coming soon</small></Link></li>
              <li><Link href="/forgot-password">Forgot Password</Link></li>
            </ul>
          </nav>
        </div>
      </div>
      <div className={styles.utility}>
        <div className="wrap">
          <p>© {year} SLRTCE Training &amp; Placement Cell. <span>All rights reserved.</span></p>
          <button type="button" onClick={backToTop}>Back to Top <ArrowUp aria-hidden="true"/></button>
        </div>
      </div>
    </footer>
  );
}
