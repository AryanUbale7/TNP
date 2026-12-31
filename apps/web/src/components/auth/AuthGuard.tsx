'use client';

import type { AuthUserDTO, UserRole } from '@tnp/shared';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { apiFetch } from '@/lib/api';
import { isUiPreview } from '@/lib/env';

interface AuthGuardProps {
  requiredRole: UserRole;
  title: string;
  children: (user: AuthUserDTO) => ReactNode;
  renderLayout?: (content: ReactNode, signOut: () => Promise<void>) => ReactNode;
}

export function AuthGuard({ requiredRole, title, children, renderLayout }: AuthGuardProps) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      try {
        const res = await apiFetch<{ user: AuthUserDTO }>('/auth/me');
        if (!active) return;

        if (!res.success || !res.data?.user) {
          router.replace('/login');
          return;
        }

        if (res.data.user.role !== requiredRole) {
          router.replace(res.data.user.dashboardPath);
          return;
        }

        setUser(res.data.user);
      } catch {
        if (active) {
          router.replace('/login');
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    void verifySession();
    return () => {
      active = false;
    };
  }, [requiredRole, router]);

  async function handleLogout() {
    await apiFetch('/auth/logout', { method: 'POST' });
    router.replace('/login');
  }

  if (checking || !user) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-16">
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600 shadow-sm">
          Verifying session and role permissions...
        </div>
      </main>
    );
  }

  const notice = isUiPreview ? (
    <p className="border-b border-[#e3c48c] bg-[#fbf1dc] px-4 py-2 text-center text-sm font-medium text-[#603f14]">
      UI preview · Sample data · Read-only
    </p>
  ) : null;

  if (renderLayout) return <>{notice}{renderLayout(children(user), handleLogout)}</>;

  return (
    <div className="min-h-screen bg-slate-50">
      {notice}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-900">{title}</h1>
            <p className="break-all text-xs text-slate-500">
              Signed in as <span className="font-medium text-slate-700">{user.email}</span> · Role:{' '}
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800">
                {user.role}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Sign Out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children(user)}</main>
    </div>
  );
}
