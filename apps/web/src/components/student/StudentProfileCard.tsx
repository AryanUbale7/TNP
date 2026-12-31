'use client';

import { CheckCircle2, Pencil, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';
import { ProfilePhotoField } from './ProfilePhotoField';

export interface DepartmentOption {
  id: string;
  name: string;
  code: string;
}

export interface StudentProfileDTO {
  id: string;
  fullName: string;
  rollNumber: string;
  departmentId: string | null;
  admissionYear: number | null;
  graduationYear: number | null;
  phone: string | null;
  photoDataUrl: string | null;
  department: DepartmentOption | null;
  updatedAt: string;
}

export interface StudentAccountDTO {
  id: string;
  email: string;
  role: string;
  status: string;
  emailVerifiedAt: string | null;
  lastLoginAt: string | null;
}

interface Props {
  account: StudentAccountDTO;
  profile: StudentProfileDTO;
  departments: DepartmentOption[];
  onUpdated: (profile: StudentProfileDTO) => void;
}

export function StudentProfileCard({ account, profile, departments, onUpdated }: Props) {
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(profile.fullName);
  const [departmentId, setDepartmentId] = useState(profile.departmentId ?? '');
  const [admissionYear, setAdmissionYear] = useState(
    profile.admissionYear ? String(profile.admissionYear) : ''
  );
  const [graduationYear, setGraduationYear] = useState(
    profile.graduationYear ? String(profile.graduationYear) : ''
  );
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [photo, setPhoto] = useState(profile.photoDataUrl ?? null);
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const currentYear = new Date().getFullYear();
  const details = [
    { label: 'Roll Number', value: profile.rollNumber },
    { label: 'Department', value: profile.department?.name },
    { label: 'Admission Year', value: profile.admissionYear },
    { label: 'Graduation Year', value: profile.graduationYear },
    { label: 'Phone Number', value: profile.phone },
  ];

  function openEdit() {
    setFullName(profile.fullName);
    setDepartmentId(profile.departmentId ?? '');
    setAdmissionYear(profile.admissionYear ? String(profile.admissionYear) : '');
    setGraduationYear(profile.graduationYear ? String(profile.graduationYear) : '');
    setPhone(profile.phone ?? '');
    setPhoto(profile.photoDataUrl ?? null);
    setError(null);
    setSuccessMsg(null);
    setEditing(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (saving || preparingPhoto) return;
    setError(null);
    setSuccessMsg(null);
    setSaving(true);

    try {
      const payload = {
        fullName: fullName.trim(),
        departmentId: departmentId === '' ? null : departmentId,
        admissionYear: admissionYear === '' ? null : Number(admissionYear),
        graduationYear: graduationYear === '' ? null : Number(graduationYear),
        phone: phone.trim() === '' ? null : phone.trim(),
        ...(photo !== (profile.photoDataUrl ?? null) && { photoDataUrl: photo }),
      };

      const res = await apiFetch<{ profile: StudentProfileDTO }>('/students/me/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });

      if (!res.success || !res.data?.profile) {
        setError(res.error?.message ?? 'Unable to update profile.');
        return;
      }

      onUpdated(res.data.profile);
      setEditing(false);
      setSuccessMsg('Profile updated successfully.');
    } catch {
      setError('Unable to reach profile service.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="student-profile-title" className="min-w-0 overflow-hidden rounded-[5px] border border-[#d9e1e8] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5">
        <h2 id="student-profile-title" className="font-[family-name:var(--serif)] text-[26px] font-semibold leading-tight text-[#123b60]">My Profile</h2>
        {!editing && (
          <button
            type="button"
            onClick={openEdit}
            className="!inline-flex items-center gap-1.5 rounded border border-[#aabcc9] px-2.5 text-sm font-semibold text-[#123b60] hover:bg-slate-50"
          >
            <Pencil className="!h-4 !w-4" aria-hidden="true"/>
            Edit Profile
          </button>
        )}
      </div>
      <div className="border-b border-slate-200 bg-[#f6f8fa] px-4 py-5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="inline-flex h-[88px] w-[66px] shrink-0 items-center justify-center overflow-hidden rounded border border-slate-200 bg-white text-[#123b60]">
            {profile.photoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.photoDataUrl} alt="Profile photo" width={66} height={88} className="h-full w-full object-cover"/>
            ) : <User className="h-5 w-5" aria-hidden="true"/>}
          </span>
          <div className="min-w-0">
            <h3 className="break-words font-[family-name:var(--serif)] text-xl font-semibold leading-tight text-[#123b60] sm:text-2xl">{profile.fullName}</h3>
            <p className="mt-1 break-all text-xs text-[#4a5e71] sm:text-sm">{account.email}</p>
            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#1c624c]">
              {account.emailVerifiedAt && <CheckCircle2 className="!h-3.5 !w-3.5" aria-hidden="true"/>}
              {account.emailVerifiedAt ? 'Email verified' : 'Email verification pending'}
            </p>
            {account.status !== 'ACTIVE' && <p className="mt-1 text-xs text-slate-600">Status: {account.status}</p>}
          </div>
        </div>

      </div>

      {successMsg && (
        <div role="status" className="mx-4 mt-4 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {successMsg}
        </div>
      )}
      {error && (
        <div role="alert" className="mx-4 mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {!editing ? (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-4 sm:px-5">
          {details.map(({ label, value }) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs text-[#4a5e71]">{label}</dt>
              <dd className="mt-0.5 break-words text-sm font-semibold text-[#123b60]">{value || 'Not set'}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4 px-4 py-5 sm:px-5">
          <ProfilePhotoField value={photo} onChange={setPhoto} onBusy={setPreparingPhoto} disabled={saving}/>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-slate-700">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="prof-phone" className="block text-xs font-medium text-slate-700">
                Phone Number (Optional)
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +91 9876543210"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="prof-dept" className="block text-xs font-medium text-slate-700">
                Department
              </label>
              <select
                id="prof-dept"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                disabled={departments.length === 0}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-50"
              >
                <option value="">
                  {departments.length === 0
                    ? 'Pending department master data'
                    : 'Select department'}
                </option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-adm" className="block text-xs font-medium text-slate-700">
                  Admission Year
                </label>
                <input
                  id="prof-adm"
                  type="number"
                  min={2000}
                  max={currentYear + 1}
                  value={admissionYear}
                  onChange={(e) => setAdmissionYear(e.target.value)}
                  placeholder="2023"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="prof-grad" className="block text-xs font-medium text-slate-700">
                  Graduation Year
                </label>
                <input
                  id="prof-grad"
                  type="number"
                  min={2000}
                  max={currentYear + 8}
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  placeholder="2027"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Verified college email and roll number are managed by the T&amp;P office.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving || preparingPhoto}
              className="rounded bg-[#922f35] px-4 py-2 text-sm font-semibold text-white hover:bg-[#76242a] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type="button"
              disabled={saving || preparingPhoto}
              onClick={() => setEditing(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
