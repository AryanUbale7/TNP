'use client';

import type { AuthUserDTO } from '@tnp/shared';
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';
import { demoAccounts, demoPassword } from '@/lib/demo-api';
import { isUiPreview } from '@/lib/env';
import styles from './Login.module.css';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<{ message: string; verify?: boolean } | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ user: AuthUserDTO }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (!res.success || !res.data?.user) {
        setError({
          message: res.error?.message ?? 'Invalid email or password.',
          verify: res.error?.code === 'EMAIL_NOT_VERIFIED',
        });
        return;
      }

      router.replace(res.data.user.dashboardPath);
    } catch {
      setError({ message: 'Unable to reach the sign-in service. Please try again.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={`uni ${styles.page}`}>
      <div className={styles.layout}>
        <aside className={styles.brand} aria-label="SLRTCE Training and Placement Cell">
          <div className={styles.brandIdentity}>
            <div className={styles.emblems} aria-hidden="true">
              <Image src="/images/college-seal.webp" alt="" width={64} height={64} priority/>
              <Image src="/images/logo.webp" alt="" width={64} height={64} priority/>
            </div>
            <div>
              <p className={styles.college}>Shree L. R. Tiwari College of Engineering</p>
              <p className={styles.department}>Training &amp; Placement Cell</p>
            </div>
          </div>
          <Link href="/" className={styles.homeLink}><ArrowLeft aria-hidden="true"/> T&amp;P Homepage</Link>
        </aside>

        <section className={styles.mainPanel} aria-labelledby="sign-in-title">
          <div className={styles.formPanel}>
            <h1 id="sign-in-title">Sign In</h1>
            <p className={styles.intro}>{isUiPreview
              ? 'Frontend preview. Select a demo account to explore its read-only dashboard.'
              : 'Use your registered email to access the T&P portal.'}</p>

            {error && (
              <div role="alert" className={styles.error}>
                {error.message}
                {error.verify && <> <Link href="/register">Open registration to verify your email.</Link></>}
              </div>
            )}

            <form onSubmit={handleSubmit} className={styles.form} aria-busy={loading}>
              <div className={styles.field}>
                <label htmlFor="email">Email Address</label>
                <input id="email" name="email" type="email" autoComplete="username" required value={email}
                  onChange={event => setEmail(event.target.value)} readOnly={loading}/>
              </div>
              <div className={styles.field}>
                <div className={styles.passwordLabel}>
                  <label htmlFor="password">Password</label>
                  {!isUiPreview && <Link href="/forgot-password">Forgot password?</Link>}
                </div>
                <div className={styles.passwordInput}>
                  <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password"
                    required value={password} onChange={event => setPassword(event.target.value)} readOnly={loading}/>
                  <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff aria-hidden="true"/> : <Eye aria-hidden="true"/>}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading} className={styles.submit}>
                {loading ? 'Signing in…' : 'Sign In'} <ArrowRight aria-hidden="true"/>
              </button>
            </form>
          </div>
          {isUiPreview ? (
            <div className={styles.demoChoices}>
              <h2>Demo accounts</h2>
              <div>
                {demoAccounts.map(account => (
                  <button key={account.role} type="button" disabled={loading} onClick={() => {
                    setEmail(account.email);
                    setPassword(demoPassword);
                    setError(null);
                  }}>{account.label}</button>
                ))}
              </div>
              <p>Choose a role to fill in its demo credentials, then select Sign In.</p>
            </div>
          ) : <div className={styles.registration}>
            <p>New student?</p>
            <Link href="/register">Student Registration <ArrowRight aria-hidden="true"/></Link>
          </div>}
        </section>
      </div>
    </main>
  );
}
