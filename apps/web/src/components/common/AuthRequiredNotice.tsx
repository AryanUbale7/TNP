import { Lock } from 'lucide-react';
import Link from 'next/link';

export function AuthRequiredNotice({ title }: { title: string }) {
  return (
    <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700">
        <Lock className="h-5 w-5" />
      </span>
      <h2 className="mt-4 text-lg font-semibold text-slate-900">
        Sign In Required to View {title}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
        This information is currently configured for authenticated portal users (pending
        college public-visibility confirmation).
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/login"
          className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
        >
          Sign In
        </Link>
        <Link
          href="/register"
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Student Self-Registration
        </Link>
      </div>
    </div>
  );
}
