import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { CookieOptions, Response } from 'express';
import type { UserRole } from '@tnp/shared';
import { env } from '../config/env.js';

const BCRYPT_ROUNDS = 12;

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  sessionId: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateOpaqueToken(bytes = 48): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function hashOpaqueToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateNumericOtp(digits = 6): string {
  const max = 10 ** digits;
  const num = crypto.randomInt(0, max);
  return String(num).padStart(digits, '0');
}

export function hashOtp(email: string, otp: string): string {
  return crypto
    .createHmac('sha256', env.OTP_HMAC_SECRET)
    .update(`${email.trim().toLowerCase()}:${otp}`)
    .digest('hex');
}

export function hashEmailKey(email: string): string {
  return crypto.createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
}

export function safeCompareHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_TTL as SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

function baseCookieOptions(httpOnly: boolean): CookieOptions {
  const options: CookieOptions = {
    httpOnly,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  };
  if (env.COOKIE_DOMAIN) {
    options.domain = env.COOKIE_DOMAIN;
  }
  return options;
}

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string): string {
  const csrfToken = generateOpaqueToken(24);
  const refreshMaxAgeMs = env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;

  res.cookie(env.ACCESS_COOKIE_NAME, accessToken, {
    ...baseCookieOptions(true),
    maxAge: 15 * 60 * 1000,
  });

  res.cookie(env.REFRESH_COOKIE_NAME, refreshToken, {
    ...baseCookieOptions(true),
    maxAge: refreshMaxAgeMs,
    path: '/api/v1/auth',
  });

  // Readable by frontend JS strictly for double-submit CSRF header
  res.cookie(env.CSRF_COOKIE_NAME, csrfToken, {
    ...baseCookieOptions(false),
    maxAge: refreshMaxAgeMs,
  });

  return csrfToken;
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(env.ACCESS_COOKIE_NAME, baseCookieOptions(true));
  res.clearCookie(env.REFRESH_COOKIE_NAME, {
    ...baseCookieOptions(true),
    path: '/api/v1/auth',
  });
  res.clearCookie(env.CSRF_COOKIE_NAME, baseCookieOptions(false));
}
