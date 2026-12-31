'use client';

import type { AuthUserDTO } from '@tnp/shared';
import { ArrowUpRight, Bell, Landmark, BriefcaseBusiness, BookOpen, GraduationCap, ChevronDown, Home, LogIn, Menu, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { apiFetch } from '@/lib/api';
import { AnnouncementTicker } from '@/components/announcements/AnnouncementTicker';

const sections = [
  { icon: Landmark, label: 'About Us', items: [['About the Cell', '/about'], ['Department Structure', '/department-structure'], ['Rules & Regulations', '/rules']] },
  { icon: BriefcaseBusiness, label: 'Placements', items: [['Placement information', '/placements'], ['Internship / OJT', '/internships'], ['Alumni & gallery', '/alumni']] },
  { icon: BookOpen, label: 'Training & Skills', items: [['Technical training', '/training/technical'], ['Non-technical training', '/training/non-technical'], ['All training programs', '/training'], ['Test your skills', '/test-your-skills']] },
];

const Session = createContext<AuthUserDTO | null>(null);

export function HeroPortalLink() {
  const user = useContext(Session);
  return <Link className="hero-portal" href={user?.dashboardPath ?? '/login'}>
    {user ? 'Dashboard' : 'Student Portal'}
  </Link>;
}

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
          <Image className="seal" src="/images/logo.webp" width={92} height={92} alt="" priority/>
          <span><span className="college-name">Shree L. R. Tiwari College of Engineering</span><strong>Training &amp; Placement Cell</strong></span>
          <Image className="college" src="/images/SLRTCE-Web-Site-Header.webp" width={640} height={80} alt="Shree L. R. Tiwari College of Engineering" priority/>
        </Link>
        <PortalActions/>
        <button ref={toggle} aria-expanded={menuOpen} aria-controls="primary-links"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={()=>{setOpen(""); setMenuOpen(!menuOpen);}}>
          {menuOpen ? <X/> : <Menu/>}
        </button>
      </div>
      <AnnouncementTicker/>
      <nav ref={nav} aria-label="Main" id="primary-links" className={menuOpen ? 'expanded' : ''}
        onClick={e => {
          if ((e.target as Element).closest('a')) {
            setOpen('');
            setMenuOpen(false);
          }
        }}>
        <div className="wrap">
          <Link href="/" className="home-link" aria-label="Home" aria-current={path === '/' ? 'page' : undefined}>
            <Home aria-hidden="true"/><span className="home-label">Home</span>
          </Link>
          {sections.map(({label, items, icon: Icon}, i) => (
            <div className="nav-group" key={label} onBlur={e=>{
              if (!e.currentTarget.contains(e.relatedTarget)) setOpen('');
            }}>
              <button data-current={items.some(([,url]) => url === path)} aria-expanded={open === label} aria-controls={'group-'+i}
                onClick={()=>setOpen(open === label ? '' : label)}>
                <Icon aria-hidden="true"/>{label}<ChevronDown aria-hidden="true"/>
              </button>
              <div hidden={open !== label} id={'group-'+i} className="nav-list">
                {items.map(([title,url])=><Link key={url} href={url} aria-current={path===url?'page':undefined}>{title}</Link>)}
              </div>
            </div>
          ))}
          <Link href="/higher-education" aria-current={path==='/higher-education'?'page':undefined}><GraduationCap aria-hidden="true"/>Higher Education</Link>
          <Link className="alerts" href="/announcements" aria-current={path.startsWith('/announcements')?'page':undefined}><Bell aria-hidden="true"/>Notifications</Link>
          {!user && <Link className="mobile-registration" href="/register">Student Registration</Link>}
        </div>
      </nav>
    </header>
    {children}
  </Session.Provider>;
}
