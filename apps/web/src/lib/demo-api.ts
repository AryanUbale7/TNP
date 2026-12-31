import { DEFAULT_TPO_PERMISSIONS, getDashboardPathForRole, type ApiResponse, type AuthUserDTO, type UserRole } from '@tnp/shared';

const sessionKey = 'slrtce-ui-preview-role';
export const demoPassword = 'SLRTCE-Demo-2026';
export const demoAccounts = [
  { label: 'Student', email: 'student@demo.example', role: 'STUDENT' },
  { label: 'TPO', email: 'tpo@demo.example', role: 'TPO' },
  { label: 'Super Admin', email: 'admin@demo.example', role: 'SUPER_ADMIN' },
] as const satisfies ReadonlyArray<{ label: string; email: string; role: UserRole }>;

function demoUser(account: (typeof demoAccounts)[number]): AuthUserDTO {
  return {
    id: 'preview-' + account.role.toLowerCase(),
    email: account.email,
    role: account.role,
    status: 'ACTIVE',
    dashboardPath: getDashboardPathForRole(account.role),
  };
}

const date = '2026-08-20T09:00:00.000Z';
const notices = [
  {
    id: 'demo-resume-workshop',
    title: 'Demo · Résumé Review Workshop',
    body: 'Sample notice showing where students would find updates on résumé preparation and interview practice.',
  },
  {
    id: 'demo-placement-orientation',
    title: 'Demo · Placement Orientation',
    body: 'Sample notice introducing the placement process and the student profile checklist.',
  },
].map(item => ({
  ...item, createdAt: date, updatedAt: date, publishAt: date, expiresAt: null,
  externalUrl: null, priority: 0, status: 'PUBLISHED',
}));
const department = { id: 'demo-department', name: 'Computer Engineering', code: 'CE' };
const permissions = { ...DEFAULT_TPO_PERMISSIONS };
const noItems = { items: [] };
const educationPlaceholders = { lorStatus: 'COMING_SOON', norStatus: 'COMING_SOON' };

function fail(code: string, message: string): ApiResponse<never> {
  return { success: false, error: { code, message } };
}

function ok<T>(data: unknown): ApiResponse<T> {
  return { success: true, data: data as T };
}

function readOnly() {
  return fail('DEMO_READ_ONLY', 'This is a read-only preview. Changes are not saved.');
}

/** Runs in the browser only when the app has no API configured. This preview grants no server access. */
export function demoApiFetch<T>(path: string, init: RequestInit): ApiResponse<T> {
  const method = init.method?.toUpperCase() ?? 'GET';
  const url = new URL(path, 'https://demo.example');
  const route = url.pathname;
  const storage = window.sessionStorage;

  if (route === '/auth/login' && method === 'POST') {
    if (typeof init.body !== 'string') return fail('INVALID_CREDENTIALS', 'Use one of the preview accounts.');
    const { email, password } = JSON.parse(init.body) as { email?: string; password?: string };
    const account = demoAccounts.find(item => item.email === email?.trim().toLowerCase());
    if (!account || password !== demoPassword) return fail('INVALID_CREDENTIALS', 'Use the demo email and password shown below.');
    storage.setItem(sessionKey, account.role);
    return ok<T>({ user: demoUser(account) });
  }

  if (route === '/auth/logout' && method === 'POST') {
    storage.removeItem(sessionKey);
    return ok<T>({});
  }
  if (method !== 'GET') return readOnly();

  const account = demoAccounts.find(item => item.role === storage.getItem(sessionKey));
  const user = account ? demoUser(account) : null;
  if (route === '/auth/me') return user ? ok<T>({ user }) : fail('UNAUTHENTICATED', 'Sign in to the demo first.');

  if (route === '/announcements/ticker') return ok<T>(noItems);
  if (route === '/announcements/visibility') return ok<T>({ mode: 'AUTHENTICATED_ONLY' });
  if (route === '/announcements' || route.startsWith('/announcements/')) {
    if (!user) return fail('AUTH_REQUIRED_FOR_CONTENT', 'Sign in to view demo announcements.');
    if (route === '/announcements') {
      const search = url.searchParams.get('search')?.trim().toLowerCase() ?? '';
      return ok<T>({ items: notices.filter(item => (item.title + ' ' + item.body).toLowerCase().includes(search)) });
    }
    const item = notices.find(notice => route === '/announcements/' + notice.id);
    return item ? ok<T>({ item }) : fail('NOT_FOUND', 'Demo announcement not found.');
  }

  if (route === '/students/me/profile' && user?.role === 'STUDENT') {
    return ok<T>({
      account: { ...user, emailVerifiedAt: date, lastLoginAt: date },
      profile: {
        id: 'demo-profile', fullName: 'Demo Student', rollNumber: 'DEMO-01',
        departmentId: department.id, department, admissionYear: 2024,
        graduationYear: 2028, phone: null, photoDataUrl: null, updatedAt: date,
      },
      departments: [department],
    });
  }

  if (route.startsWith('/tpo/') && user?.role === 'TPO') {
    const unpublished = { allowed: true, published: 0, draft: 0 };
    switch (route) {
      case '/tpo/overview':
        return ok<T>({ permissions, modules: {
          announcements: { allowed: true, published: notices.length, draft: 0 },
          departmentStructure: { allowed: true, active: 0, inactive: 0 },
          rules: unpublished, trainings: unpublished, higherEd: unpublished,
        } });
      case '/tpo/announcements': return ok<T>({ items: notices });
      case '/tpo/higher-education': return ok<T>({ ...noItems, placeholders: educationPlaceholders });
      case '/tpo/department-structure':
      case '/tpo/rules':
      case '/tpo/trainings': return ok<T>(noItems);
    }
  }

  if (route.startsWith('/admin/') && user?.role === 'SUPER_ADMIN') {
    switch (route) {
      case '/admin/tpos': return ok<T>({ tpos: [{ ...demoUser(demoAccounts[1]), permissions }] });
      case '/admin/allowed-domains': return ok<T>({ domains: [{ id: 'demo-domain', domain: 'demo.example', isActive: true }] });
      case '/admin/audit-logs':
        return ok<T>({ logs: [{ id: 'demo-log', actorRole: 'SUPER_ADMIN', action: 'DEMO_ACCOUNT_ADDED', entityType: 'User', createdAt: date }] });
      case '/admin/settings/visibility': return ok<T>({ mode: 'AUTHENTICATED_ONLY' });
    }
  }

  if (['/department-structure', '/rules', '/trainings', '/higher-education'].includes(route)) {
    if (!user) return fail('AUTH_REQUIRED_FOR_CONTENT', 'Sign in to view demo resources.');
    return ok<T>(route === '/higher-education' ? { ...noItems, placeholders: educationPlaceholders } : noItems);
  }
  return fail('DEMO_UNAVAILABLE', 'This feature is unavailable in the UI preview.');
}
