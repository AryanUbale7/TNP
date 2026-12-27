import Link from 'next/link';
import { links } from './links';

export function Footer() {
  return <footer className="uni uni-footer">
    <div className="wrap">
      <div className="footer-grid">
        <div><strong>SLRTCE</strong><p>Shree L. R. Tiwari College of Engineering</p><p>Training &amp; Placement Cell</p></div>
        <nav aria-label="Explore"><h2>Explore</h2>
          {links.slice(1).map(([url,label])=><Link key={url} href={url}>{label}</Link>)}
        </nav>
        <nav aria-label="Career resources"><h2>Career resources</h2>
          <Link href="/#placements">Campus placements</Link>
          <Link href="/#internships">Internship / OJT</Link>
          <Link href="/#assessments">Test your skills</Link>
        </nav>
        <nav aria-label="Student portal"><h2>Student portal</h2>
          <Link href="/login">Sign in</Link><Link href="/register">Student registration</Link>
          <Link href="/forgot-password">Forgot password</Link>
        </nav>
      </div>
      <small>© {new Date().getFullYear()} SLRTCE Training &amp; Placement Cell</small>
    </div>
  </footer>;
}
