export const webEnv = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? '',
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? '',
  env: process.env.NEXT_PUBLIC_ENV ?? 'development',
  csrfCookieName: process.env.NEXT_PUBLIC_CSRF_COOKIE_NAME ?? 'tnp_csrf',
  csrfHeaderName: process.env.NEXT_PUBLIC_CSRF_HEADER_NAME ?? 'x-csrf-token',
};

export const isUiPreview = !webEnv.apiUrl;
