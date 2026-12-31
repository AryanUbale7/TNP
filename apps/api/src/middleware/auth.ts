import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '@tnp/shared';
import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { verifyAccessToken } from '../lib/security.js';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  sessionId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const token = req.cookies?.[env.ACCESS_COOKIE_NAME];

  if (!token || typeof token !== 'string') {
    next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required.'));
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    const session = await prisma.authSession.findUnique({
      where: { id: payload.sessionId },
      select: {
        id: true,
        userId: true,
        revokedAt: true,
        expiresAt: true,
        user: { select: { status: true, role: true } },
      },
    });

    if (
      !session ||
      session.userId !== payload.sub ||
      session.revokedAt !== null ||
      session.expiresAt <= new Date() ||
      session.user.status !== 'ACTIVE'
    ) {
      next(new AppError(401, 'SESSION_REVOKED', 'Session is no longer active. Please sign in again.'));
      return;
    }

    req.user = {
      id: payload.sub,
      role: session.user.role,
      sessionId: payload.sessionId,
    };
    next();
  } catch {
    next(new AppError(401, 'INVALID_TOKEN', 'Access token is invalid or expired.'));
  }
}

/**
 * Attaches req.user if a valid active session cookie is present; otherwise
 * continues as unauthenticated without throwing 401.
 */
export async function optionalAuthenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = req.cookies?.[env.ACCESS_COOKIE_NAME];
  if (!token || typeof token !== 'string') {
    next();
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    const session = await prisma.authSession.findUnique({
      where: { id: payload.sessionId },
      select: {
        userId: true,
        revokedAt: true,
        expiresAt: true,
        user: { select: { status: true, role: true } },
      },
    });

    if (
      session &&
      session.userId === payload.sub &&
      session.revokedAt === null &&
      session.expiresAt > new Date() &&
      session.user.status === 'ACTIVE'
    ) {
      req.user = {
        id: payload.sub,
        role: session.user.role,
        sessionId: payload.sessionId,
      };
    }
  } catch {
    // Ignore invalid/expired token on optional auth routes
  }
  next();
}

export function authorize(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required.'));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action.'));
      return;
    }
    next();
  };
}
