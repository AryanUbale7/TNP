/**
 * Confirmed Phase 1 Roles (Requirements Analysis v1.1)
 * Exactly 3 login roles are allowed. Do not add Recruiter, HR, HoD, Faculty, or Coordinator.
 */
export const USER_ROLES = ['SUPER_ADMIN', 'TPO', 'STUDENT'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ['PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

/**
 * Configurable visibility policy while exact rule is PENDING COLLEGE CONFIRMATION.
 */
export const CONTENT_VISIBILITY_MODES = ['PUBLIC', 'AUTHENTICATED_ONLY'] as const;
export type ContentVisibilityMode = (typeof CONTENT_VISIBILITY_MODES)[number];

export interface ApiMeta {
  page?: number;
  limit?: number;
  total?: number;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  meta?: ApiMeta;
  error?: ApiErrorBody;
}

export interface AuthUserDTO {
  id: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  dashboardPath: '/dashboard/super-admin' | '/dashboard/tpo' | '/dashboard/student';
}

export function getDashboardPathForRole(
  role: UserRole
): '/dashboard/super-admin' | '/dashboard/tpo' | '/dashboard/student' {
  switch (role) {
    case 'SUPER_ADMIN':
      return '/dashboard/super-admin';
    case 'TPO':
      return '/dashboard/tpo';
    case 'STUDENT':
      return '/dashboard/student';
  }
}

export const TPO_PERMISSION_KEYS = [
  'canManageAnnouncements',
  'canManageDrives',
  'canManageHistoricalRecords',
  'canManageGallery',
  'canManageTrainings',
  'canManageInternships',
  'canManageAlumni',
  'canManageRules',
  'canManageDepartmentStructure',
  'canManageHigherEd',
] as const;

export type TpoPermissionKey = (typeof TPO_PERMISSION_KEYS)[number];
export type TpoPermissions = Record<TpoPermissionKey, boolean>;

export const DEFAULT_TPO_PERMISSIONS: TpoPermissions = {
  canManageAnnouncements: true,
  canManageDrives: true,
  canManageHistoricalRecords: true,
  canManageGallery: true,
  canManageTrainings: true,
  canManageInternships: true,
  canManageAlumni: true,
  canManageRules: true,
  canManageDepartmentStructure: true,
  canManageHigherEd: true,
};
