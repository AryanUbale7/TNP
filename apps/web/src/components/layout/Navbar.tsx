'use client';

import type { AuthUserDTO } from '@tnp/shared';
import { GraduationCap, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<AuthUserDTO | null>(null);

  useEffect(() => {
    let active = true;
    void apiFetch<{ user: AuthUserDTO }>('/auth/me')
      .then((res) => {
        if (active && res.success && res.data?.user) {
          setUser(res.data.user);
        }
      })
      .catch(() => {
        // Unauthenticated visitor
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-900 text-white">
            <GraduationCap className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold leading-tight text-slate-900">
              Training &amp; Placement Cell
            </p>
            <p className="text-xs text-slate-500">[College Name Placeholder]</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-5 text-sm font-medium text-slate-600 lg:flex">
          <Link href="/" className="transition-colors hover:text-slate-900">
            Home
          </Link>
          <Link href="/announcements" className="transition-colors hover:text-slate-900">
            Announcements
          </Link>
          <Link href="/department-structure" className="transition-colors hover:text-slate-900">
            Structure
          </Link>
          <Link href="/rules" className="transition-colors hover:text-slate-900">
            Rules
          </Link>
          <Link href="/training" className="transition-colors hover:text-slate-900">
            Training
          </Link>
          <Link href="/higher-education" className="transition-colors hover:text-slate-900">
            Higher Ed
          </Link>
          {user ? (
            <Link
              href={user.dashboardPath}
              className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              Dashboard ({user.role})
            </Link>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                href="/register"
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Student Register
              </Link>
              <Link
                href="/login"
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                Sign In
              </Link>
            </div>
          )}
        </nav>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-3 text-sm font-medium text-slate-700">
            <Link href="/" onClick={() => setMenuOpen(false)}>
              Home
            </Link>
            <Link href="/announcements" onClick={() => setMenuOpen(false)}>
              Announcements
            </Link>
            <Link href="/department-structure" onClick={() => setMenuOpen(false)}>
              T&amp;P Department Structure
            </Link>
            <Link href="/rules" onClick={() => setMenuOpen(false)}>
              Rules &amp; Regulations
            </Link>
            <Link href="/training" onClick={() => setMenuOpen(false)}>
              Training &amp; Skill Development
            </Link>
            <Link href="/higher-education" onClick={() => setMenuOpen(false)}>
              Higher Education
            </Link>
            {user ? (
              <Link
                href={user.dashboardPath}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-center text-xs font-medium text-white"
              >
                Dashboard ({user.role})
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-center text-xs font-medium text-slate-700"
                >
                  Student Self-Registration
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg bg-slate-900 px-3.5 py-2 text-center text-xs font-medium text-white"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
