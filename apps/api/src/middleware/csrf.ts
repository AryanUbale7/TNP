import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Public pre-session auth endpoints do not yet carry a CSRF cookie
const CSRF_EXEMPT_PATHS = new Set([
  '/api/v1/auth/login',
  '/api/v1/auth/register',
  '/api/v1/auth/verify-otp',
  '/api/v1/auth/resend-otp',
  '/api/v1/auth/forgot-password',
  '/api/v1/auth/reset-password',
]);

/**
 * Double-submit CSRF protection for cookie-authenticated state-changing requests.
 * Also verifies Origin header when present against the exact configured CORS_ORIGIN allowlist.
 */
export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method) || CSRF_EXEMPT_PATHS.has(req.originalUrl.split('?')[0] ?? '')) {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (origin && !env.ALLOWED_ORIGINS.includes(origin)) {
    next(new AppError(403, 'INVALID_ORIGIN', 'Request origin is not allowed.'));
    return;
  }

  const hasAuthCookie =
    Boolean(req.cookies?.[env.ACCESS_COOKIE_NAME]) ||
    Boolean(req.cookies?.[env.REFRESH_COOKIE_NAME]);

  if (!hasAuthCookie) {
    next();
    return;
  }

  const csrfCookie = req.cookies?.[env.CSRF_COOKIE_NAME];
  const csrfHeader = req.headers[env.CSRF_HEADER_NAME.toLowerCase()];

  if (
    typeof csrfCookie !== 'string' ||
    typeof csrfHeader !== 'string' ||
    csrfCookie.length === 0 ||
    csrfCookie.length !== csrfHeader.length
  ) {
    next(new AppError(403, 'CSRF_INVALID', 'Missing or invalid CSRF token.'));
    return;
  }

  const match = crypto.timingSafeEqual(Buffer.from(csrfCookie), Buffer.from(csrfHeader));
  if (!match) {
    next(new AppError(403, 'CSRF_INVALID', 'CSRF token mismatch.'));
    return;
  }

  next();
}
