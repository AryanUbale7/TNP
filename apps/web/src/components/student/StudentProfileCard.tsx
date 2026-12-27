'use client';

import { CheckCircle2, Pencil, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';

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
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  function openEdit() {
    setFullName(profile.fullName);
    setDepartmentId(profile.departmentId ?? '');
    setAdmissionYear(profile.admissionYear ? String(profile.admissionYear) : '');
    setGraduationYear(profile.graduationYear ? String(profile.graduationYear) : '');
    setPhone(profile.phone ?? '');
    setError(null);
    setSuccessMsg(null);
    setEditing(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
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
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700">
            <User className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-slate-900">{profile.fullName}</h2>
            <p className="break-all text-xs text-slate-500">
              Roll No: <span className="font-mono font-medium text-slate-700">{profile.rollNumber}</span>
              {' · '}
              {account.email}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
                <CheckCircle2 className="h-3 w-3" />
                {account.emailVerifiedAt ? 'Email Verified' : 'Pending Verification'}
              </span>
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                Status: {account.status}
              </span>
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                Role: {account.role}
              </span>
            </div>
          </div>
        </div>

        {!editing && (
          <button
            type="button"
            onClick={openEdit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Profile
          </button>
        )}
      </div>

      {successMsg && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {successMsg}
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {!editing ? (
        <div className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Full Name</p>
            <p className="mt-0.5 font-medium text-slate-900">{profile.fullName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Roll Number (Locked)</p>
            <p className="mt-0.5 font-mono font-medium text-slate-900">{profile.rollNumber}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Department</p>
            <p className="mt-0.5 font-medium text-slate-900">
              {profile.department ? `${profile.department.name} (${profile.department.code})` : 'Not set'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Admission Year</p>
            <p className="mt-0.5 font-medium text-slate-900">
              {profile.admissionYear ?? 'Not set'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Graduation Year</p>
            <p className="mt-0.5 font-medium text-slate-900">
              {profile.graduationYear ?? 'Not set'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Phone</p>
            <p className="mt-0.5 font-medium text-slate-900">{profile.phone ?? 'Not set'}</p>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSave(e)} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                  max={2030}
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
                  max={2035}
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  placeholder="2027"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Verified college email, roll number, role, and account status cannot be changed by
            students. Additional academic fields remain pending college confirmation.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type="button"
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
