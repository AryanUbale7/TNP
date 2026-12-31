'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ProfilePhotoField } from '@/components/student/ProfilePhotoField';
import { apiFetch } from '@/lib/api';

type CodeDelivery = 'console' | 'mailpit' | 'smtp' | 'resend' | 'ses';

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<'REGISTER' | 'VERIFY_OTP'>('REGISTER');
  const [fullName, setFullName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [admissionYear, setAdmissionYear] = useState('');
  const [graduationYear, setGraduationYear] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  const [otp, setOtp] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [delivery, setDelivery] = useState<CodeDelivery>();
  const [resumingVerification, setResumingVerification] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const otpInput = useRef<HTMLInputElement>(null);
  const verificationEmail = useRef<HTMLInputElement>(null);
  const currentYear = new Date().getFullYear();

  useEffect(() => {
    if (step === 'VERIFY_OTP') {
      (resumingVerification ? verificationEmail : otpInput).current?.focus();
    }
  }, [step, resumingVerification]);

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    if (loading || preparingPhoto) return;
    setError(null);
    setMessage(null);
    if (password !== confirmPassword) {
      setError('Passwords don’t match.');
      return;
    }
    if (admissionYear && graduationYear && Number(graduationYear) < Number(admissionYear)) {
      setError('Graduation year must be the same as or later than admission year.');
      return;
    }
    setLoading(true);

    try {
      const res = await apiFetch<{ email: string; message: string; delivery: CodeDelivery }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName, rollNumber, email, password,
          ...(phone.trim() && { phone: phone.trim() }),
          ...(admissionYear && { admissionYear: Number(admissionYear) }),
          ...(graduationYear && { graduationYear: Number(graduationYear) }),
          ...(photo && { photoDataUrl: photo }),
        }),
      });

      if (!res.success) {
        setError(res.error?.message ?? 'Registration failed.');
        return;
      }

      setMessage(res.data?.message ?? 'Verification code queued.');
      setDelivery(res.data?.delivery);
      setEmail(res.data?.email ?? email.trim().toLowerCase());
      setPassword('');
      setConfirmPassword('');
      setPhoto(null);
      setStep('VERIFY_OTP');
    } catch {
      setError('Unable to reach registration server.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const res = await apiFetch<{ message: string }>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp }),
      });

      if (!res.success) {
        setError(res.error?.message ?? 'OTP verification failed.');
        return;
      }

      router.replace('/login');
    } catch {
      setError('Unable to verify OTP.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    if (loading || verificationEmail.current && !verificationEmail.current.reportValidity()) return;
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string; delivery: CodeDelivery }>('/auth/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      if (!res.success) {
        setError(res.error?.message ?? 'Could not resend OTP.');
      } else {
        setDelivery(res.data?.delivery);
        setMessage(res.data?.message ?? 'A new OTP has been queued.');
      }
    } catch {
      setError('Unable to resend OTP.');
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 focus:border-[#123b60] focus:outline focus:outline-1 focus:outline-[#123b60]';
  const primaryStyle = '!inline-flex min-h-11 items-center justify-center gap-2 rounded bg-[#922f35] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#76242a] disabled:opacity-60';

  return (
    <main className="uni min-h-screen !bg-[#f6f4ef] px-4 py-6 sm:px-7 sm:py-10">
      <div className="mx-auto max-w-5xl border-t-4 border-[#922f35] bg-white shadow-sm ring-1 ring-slate-200">
        <header className="flex items-center gap-4 border-b border-slate-200 px-5 py-4 sm:px-8">
          <Link href="/" aria-label="SLRTCE Training and Placement home" className="shrink-0">
            <Image src="/images/logo.webp" alt="" width={52} height={52} priority/>
          </Link>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-snug text-[#123b60] sm:text-base">Shree L. R. Tiwari College of Engineering</p>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">Training &amp; Placement Cell</p>
          </div>
        </header>

        <div className="px-5 py-6 sm:px-8 sm:py-7">
          <p className="mb-2 text-sm font-semibold text-[#922f35]">{step === 'REGISTER' ? 'Step 1 of 2 · Account setup' : 'Step 2 of 2 · Email verification'}</p>
          <h1 className="font-[family-name:var(--serif)] text-3xl font-semibold leading-tight text-[#123b60] sm:text-4xl">
            {step === 'REGISTER' ? 'Student Registration' : 'Verify your college email'}
          </h1>
          <p className="mt-2 max-w-prose text-sm text-slate-600">
            {step === 'REGISTER' ? 'Use your approved college email. We’ll send a one-time code to verify your account.'
              : delivery === 'console' ? 'Email delivery is disabled in this local setup.'
              : delivery === 'mailpit' ? <>Get the six-digit code from the <a href="http://localhost:8025" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">local Mailpit inbox</a>.</>
              : resumingVerification ? 'Enter your registered college email and verification code.'
              : <>Enter the six-digit verification code for <strong className="break-all">{email}</strong>.</>}
          </p>

          {error && <p role="alert" className="mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
          {message && <p role="status" className="mt-4 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</p>}

          {step === 'REGISTER' ? (
            <form onSubmit={handleRegister} className="mt-6 space-y-6">
              <fieldset disabled={loading} className="min-w-0">
                <legend className="mb-3 text-lg font-semibold text-[#123b60]">Personal details</legend>
                <ProfilePhotoField value={photo} onChange={setPhoto} onBusy={setPreparingPhoto} disabled={loading}/>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-medium">
                    Full Name
                    <input name="fullName" autoComplete="name" required minLength={2} maxLength={120}
                      value={fullName} onChange={e => setFullName(e.target.value)} className={inputStyle}/>
                  </label>
                  <label className="text-sm font-medium">
                    Phone Number <span className="text-xs font-normal text-slate-600">(Optional)</span>
                    <input name="phone" type="tel" autoComplete="tel" minLength={7} maxLength={20}
                      value={phone} onChange={e => setPhone(e.target.value)} className={inputStyle}/>
                  </label>
                </div>
              </fieldset>

              <fieldset disabled={loading} className="min-w-0 border-t border-slate-200 pt-3">
                <legend className="pr-3 text-lg font-semibold text-[#123b60]">Academic details</legend>
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="text-sm font-medium">
                    Roll Number
                    <input name="rollNumber" required minLength={2} maxLength={40}
                      value={rollNumber} onChange={e => setRollNumber(e.target.value)} className={inputStyle}/>
                  </label>
                  <label className="text-sm font-medium">
                    Admission Year <span className="text-xs font-normal text-slate-600">(Optional)</span>
                    <input name="admissionYear" type="number" inputMode="numeric" min={2000} max={currentYear + 1}
                      value={admissionYear} onChange={e => setAdmissionYear(e.target.value)} className={inputStyle}/>
                  </label>
                  <label className="text-sm font-medium">
                    Graduation Year <span className="text-xs font-normal text-slate-600">(Optional)</span>
                    <input name="graduationYear" type="number" inputMode="numeric" min={2000} max={currentYear + 8}
                      value={graduationYear} onChange={e => setGraduationYear(e.target.value)} className={inputStyle}/>
                  </label>
                </div>
              </fieldset>

              <fieldset disabled={loading} className="min-w-0 border-t border-slate-200 pt-3">
                <legend className="pr-3 text-lg font-semibold text-[#123b60]">Account details</legend>
                <label className="block text-sm font-medium">
                  College Email Address
                  <input name="email" type="email" autoComplete="email" required
                    value={email} onChange={e => setEmail(e.target.value)} className={inputStyle}/>
                </label>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="register-password" className="block text-sm font-medium">Password</label>
                    <div className="relative">
                      <input id="register-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password"
                        required minLength={8} maxLength={128} aria-describedby="register-password-hint"
                        value={password} onChange={e => setPassword(e.target.value)} className={inputStyle + ' pr-12'}/>
                      <button type="button" onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}
                        className="absolute bottom-0 right-0 text-slate-600">
                        {showPassword ? <EyeOff aria-hidden="true"/> : <Eye aria-hidden="true"/>}
                      </button>
                    </div>
                    <p id="register-password-hint" className="mt-1 text-xs text-slate-600">Use at least 8 characters.</p>
                  </div>
                  <label className="text-sm font-medium">
                    Confirm Password
                    <input name="confirmPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required
                      minLength={8} maxLength={128} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
                      className={inputStyle}/>
                  </label>
                </div>
              </fieldset>

              <button type="submit" disabled={loading || preparingPhoto} className={primaryStyle + ' w-full sm:w-auto'}>
                {loading ? 'Registering…' : 'Register & Send OTP'} <ArrowRight aria-hidden="true"/>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-6 max-w-md space-y-4">
              {resumingVerification && (
                <label className="block text-sm font-medium">
                  College Email Address
                  <input ref={verificationEmail} type="email" required autoComplete="email" value={email}
                    onChange={e => setEmail(e.target.value)} className={inputStyle}/>
                </label>
              )}
              <label className="block text-sm font-medium">
                6-Digit Email OTP
                <input ref={otpInput} name="otp" type="text" inputMode="numeric" autoComplete="one-time-code"
                  pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={e => setOtp(e.target.value)}
                  className={inputStyle + ' tracking-widest'}/>
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={loading} className={primaryStyle}>
                  {loading ? 'Verifying…' : 'Verify OTP & Activate Account'}
                </button>
                <button type="button" disabled={loading} onClick={handleResendOtp}
                  className="min-h-11 rounded border border-slate-300 px-4 text-sm font-medium text-[#123b60] hover:bg-slate-50">
                  Resend OTP
                </button>
              </div>
            </form>
          )}

          <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-slate-200 pt-4 text-sm text-[#123b60]">
            <Link href="/login" className="underline underline-offset-4">Already verified? Sign in</Link>
            {step === 'REGISTER' && <button type="button" disabled={loading} className="!min-h-0 underline underline-offset-4"
              onClick={() => { setError(null); setMessage(null); setResumingVerification(true); setStep('VERIFY_OTP'); }}>
              Already registered? Verify email
            </button>}
            <Link href="/" className="underline underline-offset-4">Back to home</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
