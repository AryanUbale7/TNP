import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Training &amp; Placement Cell
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              [College Name Placeholder]
              <br />
              [Campus Address Placeholder — Pending College Confirmation]
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Portal Links
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/" className="hover:text-slate-900">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/announcements" className="hover:text-slate-900">
                  Announcements
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-slate-900">
                  Student Self-Registration
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-slate-900">
                  Portal Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Official Contact
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              Email: [tnp-contact@college-domain.placeholder]
              <br />
              Office Hours: [Pending College Confirmation]
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6 text-xs text-slate-400">
          © {new Date().getFullYear()} [College Name Placeholder] — Training &amp; Placement
          Management Portal.
        </div>
      </div>
    </footer>
  );
}
