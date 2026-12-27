'use client';

import type { AuthUserDTO } from '@tnp/shared';
import { ArrowUpRight, LogIn, Menu, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { apiFetch } from '@/lib/api';
import { links } from './links';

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

  return <Session.Provider value={user}>
    <header className="uni mast" onKeyDown={e => {
      if (e.key === 'Escape' && menuOpen) {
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
          aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={()=>setMenuOpen(!menuOpen)}>
          {menuOpen ? <X/> : <Menu/>}
        </button>
      </div>
      <nav aria-label="Main" id="primary-links" className={menuOpen ? 'expanded' : ''}>
        <div className="wrap">
          {links.map(([url,label])=><Link key={url} href={url}
            aria-current={path===url || path.startsWith(url+'/') ? 'page' : undefined}
            onClick={()=>setMenuOpen(false)}>{label}</Link>)}
          {!user && <Link className="mobile-registration" href="/register">Student Registration</Link>}
        </div>
      </nav>
    </header>
    {children}
  </Session.Provider>;
}
