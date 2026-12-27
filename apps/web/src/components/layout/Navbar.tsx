'use client';

import type { AuthUserDTO } from '@tnp/shared';
import { ArrowUpRight, Bell, ChevronDown, LogIn, Menu, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { apiFetch } from '@/lib/api';
const sections = [
  { label: 'About Us', items: [['About the Cell', '/#about'], ['Department Structure', '/department-structure'], ['Rules & Regulations', '/rules']] },
  { label: 'Placements', items: [['Placement information', '/#placements'], ['Internship / OJT', '/#internships'], ['Alumni & gallery', '/#community']] },
  { label: 'Training & Skills', items: [['Technical training', '/#technical'], ['Non-technical training', '/#non-technical'], ['All training programs', '/training'], ['Test your skills', '/#assessments']] },
];

const Session = createContext<AuthUserDTO | null>(null);

export function PortalActions() {
  const user = useContext(Session);
  return <div className="portal-actions">
    {!user && <Link href="/register">Student Registration</Link>}
    <Link className="uni-btn" href={user?.dashboardPath ?? '/login'}>
      {user ? 'Dashboard' : 'Sign In'} {user ? <ArrowUpRight/> : <LogIn/>}
    </Link>
  </div>;
}

export function Navbar({children}: {children?: ReactNode}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState('');
  const nav = useRef<HTMLElement>(null);
  const path = usePathname();

  useEffect(() => {
    let active = true;
    void apiFetch<{ user: AuthUserDTO }>('/auth/me')
      .then(res => {
        if (active && res.success && res.data?.user) setUser(res.data.user);
      })
      .catch(() => { /* Keep guest navigation available offline. */ });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (!nav.current?.contains(event.target as Node)) setOpen('');
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);

  return <Session.Provider value={user}>
    <header className="uni mast" onKeyDown={e => {
      if (e.key !== 'Escape') return;
      if (open) {
        nav.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus();
        setOpen('');
      } else if (menuOpen) {
        setMenuOpen(false);
        toggle.current?.focus();
      }
    }}>
      <div className="wrap identity">
        <Link href="/" className="brand">
          <Image className="college" src="/images/college.webp" width={435} height={101} alt="Shree L. R. Tiwari College of Engineering" priority/>
          <Image className="seal" src="/images/logo.webp" width={80} height={80} alt="" priority/>
          <span><span className="college-name">Shree L. R. Tiwari College of Engineering</span><strong>Training &amp; Placement Cell</strong></span>
        </Link>
        <PortalActions/>
        <button ref={toggle} aria-expanded={menuOpen} aria-controls="primary-links"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={()=>{setOpen(""); setMenuOpen(!menuOpen);}}>
          {menuOpen ? <X/> : <Menu/>}
        </button>
      </div>
      <nav ref={nav} aria-label="Main" id="primary-links" className={menuOpen ? 'expanded' : ''}
        onClick={e => {
          if ((e.target as Element).closest('a')) {
            setOpen('');
            setMenuOpen(false);
          }
        }}>
        <div className="wrap">
          <Link href="/" aria-current={path === '/' ? 'page' : undefined}>Home</Link>
          {sections.map(({label, items}, i) => (
            <div className="nav-group" key={label} onBlur={e=>{
              if (!e.currentTarget.contains(e.relatedTarget)) setOpen('');
            }}>
              <button aria-expanded={open === label} aria-controls={'group-'+i}
                onClick={()=>setOpen(open === label ? '' : label)}>
                {label}<ChevronDown aria-hidden="true"/>
              </button>
              <div hidden={open !== label} id={'group-'+i} className="nav-list">
                {items.map(([title,url])=><Link key={url} href={url} aria-current={path===url?'page':undefined}>{title}</Link>)}
              </div>
            </div>
          ))}
          <Link href="/higher-education" aria-current={path==='/higher-education'?'page':undefined}>Higher Education</Link>
          <Link className="alerts" href="/announcements" aria-current={path.startsWith('/announcements')?'page':undefined}><Bell aria-hidden="true"/>Notifications</Link>
          {!user && <Link className="mobile-registration" href="/register">Student Registration</Link>}
        </div>
      </nav>
    </header>
    {children}
  </Session.Provider>;
}
