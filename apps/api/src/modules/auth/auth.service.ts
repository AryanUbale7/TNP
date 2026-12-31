import crypto from 'node:crypto';
import { getDashboardPathForRole, type AuthUserDTO, type UserRole } from '@tnp/shared';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { enqueueOtpEmail } from '../../lib/queues.js';
import { redis } from '../../lib/redis.js';
import { normalizeStudentPhoto } from '../students/student-photo.js';
import {
  generateNumericOtp,
  generateOpaqueToken,
  hashEmailKey,
  hashOpaqueToken,
  hashOtp,
  hashPassword,
  safeCompareHex,
  signAccessToken,
  verifyPassword,
} from '../../lib/security.js';
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterStudentInput,
  ResetPasswordInput,
  VerifyOtpInput,
} from './auth.schemas.js';

function otpKey(email: string, purpose: 'verify' | 'reset' = 'verify'): string {
  return `otp:${purpose}:${hashEmailKey(email)}`;
}

function otpCooldownKey(email: string, purpose: 'verify' | 'reset' = 'verify'): string {
  return `otp:cd:${purpose}:${hashEmailKey(email)}`;
}

function toAuthUserDTO(user: {
  id: string;
  email: string;
  role: UserRole;
  status: 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED';
}): AuthUserDTO {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    status: user.status,
    dashboardPath: getDashboardPathForRole(user.role),
  };
}

async function isEmailDomainAllowed(email: string): Promise<boolean> {
  const domain = email.split('@')[1]?.toLowerCase();
  if (!domain) return false;

  const dbDomain = await prisma.allowedEmailDomain.findUnique({
    where: { domain },
  });

  if (dbDomain) {
    return dbDomain.isActive;
  }

  // Fallback to configurable placeholder domain during local development
  return domain === env.INITIAL_ALLOWED_EMAIL_DOMAIN.toLowerCase();
}

async function issueAndQueueOtp(
  email: string,
  purpose: 'VERIFY_EMAIL' | 'RESET_PASSWORD' = 'VERIFY_EMAIL'
): Promise<void> {
  const keyPrefix = purpose === 'VERIFY_EMAIL' ? 'verify' : 'reset';
  const cdKey = otpCooldownKey(email, keyPrefix);
  const cooldownActive = await redis.get(cdKey);
  if (cooldownActive) {
    throw new AppError(429, 'OTP_COOLDOWN', 'Please wait before requesting another OTP.');
  }

  const otp = generateNumericOtp(6);
  const key = otpKey(email, keyPrefix);

  await redis.hset(key, {
    hash: hashOtp(email, otp),
    attempts: '0',
  });
  await redis.expire(key, env.OTP_TTL_SECONDS);
  await redis.set(cdKey, '1', 'EX', env.OTP_RESEND_COOLDOWN_SECONDS);

  await enqueueOtpEmail({
    to: email,
    otp,
    purpose,
  });
}

export async function registerStudent(input: RegisterStudentInput): Promise<{ email: string }> {
  const allowed = await isEmailDomainAllowed(input.email);
  if (!allowed) {
    throw new AppError(
      400,
      'DOMAIN_NOT_ALLOWED',
      'Registration requires an approved college email address.'
    );
  }

  const existingEmail = await prisma.user.findUnique({ where: { email: input.email } });
  if (existingEmail) {
    throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
  }

  const existingRoll = await prisma.studentProfile.findUnique({
    where: { rollNumber: input.rollNumber },
  });
  if (existingRoll) {
    throw new AppError(409, 'ROLL_NUMBER_EXISTS', 'This roll number is already registered.');
  }

  const photo = input.photoDataUrl ? normalizeStudentPhoto(input.photoDataUrl) : undefined;
  const passwordHash = await hashPassword(input.password);

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        role: 'STUDENT',
        status: 'PENDING_VERIFICATION',
      },
    });

    await tx.studentProfile.create({
      data: {
        userId: user.id,
        fullName: input.fullName,
        rollNumber: input.rollNumber,
        admissionYear: input.admissionYear,
        graduationYear: input.graduationYear,
        phone: input.phone,
        ...(photo ? { photo: { create: { jpeg: photo } } } : {}),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: 'STUDENT',
        action: 'STUDENT_REGISTERED',
        entityType: 'User',
        entityId: user.id,
        metadata: { email: user.email },
      },
    });
  });

  await issueAndQueueOtp(input.email, 'VERIFY_EMAIL');
  return { email: input.email };
}

export async function resendVerificationOtp(email: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.role !== 'STUDENT' || user.status !== 'PENDING_VERIFICATION') {
    // Avoid account enumeration
    return;
  }
  await issueAndQueueOtp(email);
}

export async function verifyStudentOtp(input: VerifyOtpInput): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || user.role !== 'STUDENT') {
    throw new AppError(400, 'INVALID_OTP', 'Invalid or expired OTP.');
  }
  if (user.status === 'ACTIVE') {
    return;
  }

  const key = otpKey(input.email);
  const record = await redis.hgetall(key);

  if (!record.hash) {
    throw new AppError(400, 'INVALID_OTP', 'Invalid or expired OTP.');
  }

  const attempts = Number(record.attempts ?? '0');
  if (attempts >= env.OTP_MAX_ATTEMPTS) {
    await redis.del(key);
    throw new AppError(429, 'OTP_MAX_ATTEMPTS', 'Too many invalid attempts. Please request a new OTP.');
  }

  const candidateHash = hashOtp(input.email, input.otp);
  if (!safeCompareHex(candidateHash, record.hash)) {
    const nextAttempts = await redis.hincrby(key, 'attempts', 1);
    if (nextAttempts >= env.OTP_MAX_ATTEMPTS) {
      await redis.del(key);
    }
    throw new AppError(400, 'INVALID_OTP', 'Invalid or expired OTP.');
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: 'STUDENT',
        action: 'STUDENT_EMAIL_VERIFIED',
        entityType: 'User',
        entityId: user.id,
      },
    });
  });

  await redis.del(key);
  await redis.del(otpCooldownKey(input.email, 'verify'));
}

export async function requestPasswordReset(
  input: ForgotPasswordInput,
  ipAddress?: string
): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || user.status !== 'ACTIVE') {
    // Prevent account enumeration
    return;
  }

  await issueAndQueueOtp(input.email, 'RESET_PASSWORD');
  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: 'PASSWORD_RESET_REQUESTED',
      entityType: 'User',
      entityId: user.id,
      ipAddress,
    },
  });
}

export async function resetPasswordWithOtp(
  input: ResetPasswordInput,
  ipAddress?: string
): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || user.status !== 'ACTIVE') {
    throw new AppError(400, 'INVALID_OTP', 'Invalid or expired OTP.');
  }

  const key = otpKey(input.email, 'reset');
  const record = await redis.hgetall(key);
  if (!record.hash) {
    throw new AppError(400, 'INVALID_OTP', 'Invalid or expired OTP.');
  }

  const attempts = Number(record.attempts ?? '0');
  if (attempts >= env.OTP_MAX_ATTEMPTS) {
    await redis.del(key);
    throw new AppError(429, 'OTP_MAX_ATTEMPTS', 'Too many invalid attempts. Please request a new OTP.');
  }

  const candidateHash = hashOtp(input.email, input.otp);
  if (!safeCompareHex(candidateHash, record.hash)) {
    const nextAttempts = await redis.hincrby(key, 'attempts', 1);
    if (nextAttempts >= env.OTP_MAX_ATTEMPTS) {
      await redis.del(key);
    }
    throw new AppError(400, 'INVALID_OTP', 'Invalid or expired OTP.');
  }

  const newPasswordHash = await hashPassword(input.newPassword);
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { passwordHash: newPasswordHash },
    });

    // Revoke all active sessions on password reset
    await tx.authSession.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: now },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: user.role,
        action: 'PASSWORD_RESET_COMPLETED',
        entityType: 'User',
        entityId: user.id,
        ipAddress,
      },
    });
  });

  await redis.del(key);
  await redis.del(otpCooldownKey(input.email, 'reset'));
}

export async function loginUser(
  input: LoginInput,
  meta: { ipAddress?: string; userAgent?: string }
): Promise<{ user: AuthUserDTO; accessToken: string; refreshToken: string }> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  if (user.status === 'PENDING_VERIFICATION') {
    throw new AppError(403, 'EMAIL_NOT_VERIFIED', 'Please verify your college email with OTP first.');
  }

  if (user.status === 'SUSPENDED') {
    throw new AppError(403, 'ACCOUNT_SUSPENDED', 'Your account has been suspended.');
  }

  const refreshToken = generateOpaqueToken(48);
  const refreshTokenHash = hashOpaqueToken(refreshToken);
  const familyId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  const session = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const createdSession = await tx.authSession.create({
      data: {
        userId: user.id,
        familyId,
        refreshTokenHash,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        expiresAt,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: user.role,
        action: 'USER_LOGIN',
        entityType: 'AuthSession',
        entityId: createdSession.id,
        ipAddress: meta.ipAddress,
      },
    });

    return createdSession;
  });

  const accessToken = signAccessToken({
    sub: user.id,
    role: user.role,
    sessionId: session.id,
  });

  return {
    user: toAuthUserDTO(user),
    accessToken,
    refreshToken,
  };
}

/**
 * Atomic refresh-token rotation with reuse detection.
 * If an already-revoked/rotated token is presented again, ALL sessions in the same
 * familyId are revoked inside the transaction and an AuditLog entry is written.
 */
export async function rotateRefreshToken(
  incomingRefreshToken: string,
  meta: { ipAddress?: string; userAgent?: string }
): Promise<{ user: AuthUserDTO; accessToken: string; refreshToken: string }> {
  const tokenHash = hashOpaqueToken(incomingRefreshToken);
  const now = new Date();
  const newRefreshToken = generateOpaqueToken(48);
  const newRefreshTokenHash = hashOpaqueToken(newRefreshToken);
  const newExpiresAt = new Date(now.getTime() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  const outcome = await prisma.$transaction(async (tx) => {
    const existing = await tx.authSession.findUnique({
      where: { refreshTokenHash: tokenHash },
      include: { user: true },
    });

    if (!existing) {
      return { status: 'INVALID' as const };
    }

    // Reuse detection: token was already revoked/rotated
    if (existing.revokedAt !== null) {
      await tx.authSession.updateMany({
        where: { familyId: existing.familyId, revokedAt: null },
        data: { revokedAt: now },
      });

      await tx.auditLog.create({
        data: {
          actorId: existing.userId,
          actorRole: existing.user.role,
          action: 'TOKEN_REUSE_DETECTED',
          entityType: 'AuthSession',
          entityId: existing.id,
          ipAddress: meta.ipAddress,
          metadata: { familyId: existing.familyId },
        },
      });

      logger.warn(
        { userId: existing.userId, familyId: existing.familyId },
        'Refresh token reuse detected — revoked entire session family'
      );

      return { status: 'REUSED' as const };
    }

    if (existing.expiresAt <= now) {
      await tx.authSession.update({
        where: { id: existing.id },
        data: { revokedAt: now },
      });
      return { status: 'EXPIRED' as const };
    }

    if (existing.user.status !== 'ACTIVE') {
      await tx.authSession.update({
        where: { id: existing.id },
        data: { revokedAt: now },
      });
      return { status: 'INACTIVE' as const };
    }

    // Optimistic atomic claim: only succeed if revokedAt is still null
    const nextSessionId = crypto.randomUUID();
    const claim = await tx.authSession.updateMany({
      where: { id: existing.id, revokedAt: null },
      data: {
        revokedAt: now,
        replacedBySessionId: nextSessionId,
      },
    });

    if (claim.count !== 1) {
      // Concurrent replay detected inside transaction boundary
      await tx.authSession.updateMany({
        where: { familyId: existing.familyId, revokedAt: null },
        data: { revokedAt: now },
      });
      return { status: 'REUSED' as const };
    }

    const nextSession = await tx.authSession.create({
      data: {
        id: nextSessionId,
        userId: existing.userId,
        familyId: existing.familyId,
        refreshTokenHash: newRefreshTokenHash,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        expiresAt: newExpiresAt,
      },
    });

    return {
      status: 'ROTATED' as const,
      user: existing.user,
      sessionId: nextSession.id,
    };
  });

  if (outcome.status !== 'ROTATED') {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Session expired or invalidated. Please sign in again.');
  }

  const accessToken = signAccessToken({
    sub: outcome.user.id,
    role: outcome.user.role,
    sessionId: outcome.sessionId,
  });

  return {
    user: toAuthUserDTO(outcome.user),
    accessToken,
    refreshToken: newRefreshToken,
  };
}

export async function revokeSessionByRefreshToken(
  refreshToken: string | undefined,
  ipAddress?: string
): Promise<void> {
  if (!refreshToken) return;
  const tokenHash = hashOpaqueToken(refreshToken);
  const existing = await prisma.authSession.findUnique({
    where: { refreshTokenHash: tokenHash },
    include: { user: { select: { role: true } } },
  });
  if (!existing || existing.revokedAt !== null) return;

  await prisma.$transaction(async (tx) => {
    await tx.authSession.updateMany({
      where: { id: existing.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await tx.auditLog.create({
      data: {
        actorId: existing.userId,
        actorRole: existing.user.role,
        action: 'USER_LOGOUT',
        entityType: 'AuthSession',
        entityId: existing.id,
        ipAddress,
      },
    });
  });
}

export async function getCurrentUser(userId: string): Promise<AuthUserDTO> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
  }
  return toAuthUserDTO(user);
}
