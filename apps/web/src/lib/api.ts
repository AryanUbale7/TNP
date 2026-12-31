import type { ApiResponse } from '@tnp/shared';
import { isUiPreview, webEnv } from './env';

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=').slice(1).join('=')) : null;
}

const NO_REFRESH_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/verify-otp',
  '/auth/resend-otp',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/refresh',
]);

async function rawFetch<T>(path: string, init: RequestInit = {}): Promise<{ status: number; body: ApiResponse<T> }> {
  if (!webEnv.apiUrl) {
    throw new Error('NEXT_PUBLIC_API_URL is not configured.');
  }

  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);

  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrfToken = readCookie(webEnv.csrfCookieName);
    if (csrfToken) {
      headers.set(webEnv.csrfHeaderName, csrfToken);
    }
  }

  const response = await fetch(`${webEnv.apiUrl}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  const body = (await response.json()) as ApiResponse<T>;
  return { status: response.status, body };
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<ApiResponse<T>> {
  if (isUiPreview && typeof window !== 'undefined') {
    const { demoApiFetch } = await import('./demo-api');
    return demoApiFetch<T>(path, init);
  }
  const first = await rawFetch<T>(path, init);

  if (first.status === 401 && !NO_REFRESH_PATHS.has(path)) {
    const refreshed = await rawFetch('/auth/refresh', { method: 'POST' });
    if (refreshed.status === 200 && refreshed.body.success) {
      const retry = await rawFetch<T>(path, init);
      return retry.body;
    }
  }

  return first.body;
}
