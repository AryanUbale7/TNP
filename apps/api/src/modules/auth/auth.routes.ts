import { Router } from 'express';
import { env } from '../../config/env.js';
import { clearAuthCookies, setAuthCookies } from '../../lib/security.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { rateLimit } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerStudentSchema,
  resendOtpSchema,
  resetPasswordSchema,
  verifyOtpSchema,
} from './auth.schemas.js';
import {
  getCurrentUser,
  loginUser,
  registerStudent,
  requestPasswordReset,
  resendVerificationOtp,
  resetPasswordWithOtp,
  revokeSessionByRefreshToken,
  rotateRefreshToken,
  verifyStudentOtp,
} from './auth.service.js';

export const authRouter = Router();
const codeDeliveryMessage = env.EMAIL_DRIVER === 'mailpit'
  ? 'Registration created. Open the local test inbox to get your verification code.'
  : env.EMAIL_DRIVER === 'console'
    ? 'Registration created. Email delivery is disabled in this local setup.'
    : 'Registration created. Check your college email for the verification code.';

// Strictly Student self-registration only — there is NO POST /students endpoint anywhere.
authRouter.post(
  '/register',
  rateLimit({ keyPrefix: 'auth-register', windowSeconds: 900, maxRequests: 15 }),
  validateBody(registerStudentSchema),
  async (req, res, next) => {
    try {
      const result = await registerStudent(req.body);
      res.status(201).json({
        success: true,
        data: {
          email: result.email,
          message: codeDeliveryMessage,
          delivery: env.EMAIL_DRIVER,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  '/verify-otp',
  rateLimit({ keyPrefix: 'auth-verify-otp', windowSeconds: 600, maxRequests: 20 }),
  validateBody(verifyOtpSchema),
  async (req, res, next) => {
    try {
      await verifyStudentOtp(req.body);
      res.json({
        success: true,
        data: { message: 'Email verified successfully. You may now sign in.' },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  '/resend-otp',
  rateLimit({ keyPrefix: 'auth-resend-otp', windowSeconds: 600, maxRequests: 10 }),
  validateBody(resendOtpSchema),
  async (req, res, next) => {
    try {
      await resendVerificationOtp(req.body.email);
      res.json({
        success: true,
        data: {
          message: 'If an unverified account exists, a new OTP has been queued.',
          delivery: env.EMAIL_DRIVER,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  '/login',
  rateLimit({ keyPrefix: 'auth-login', windowSeconds: 900, maxRequests: 20 }),
  validateBody(loginSchema),
  async (req, res, next) => {
    try {
      const result = await loginUser(req.body, {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      const csrfToken = setAuthCookies(res, result.accessToken, result.refreshToken);
      res.json({
        success: true,
        data: {
          user: result.user,
          csrfToken,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post('/refresh', async (req, res, next) => {
  try {
    const incomingToken = req.cookies?.[env.REFRESH_COOKIE_NAME];
    if (typeof incomingToken !== 'string' || incomingToken.length === 0) {
      clearAuthCookies(res);
      res.status(401).json({
        success: false,
        error: { code: 'MISSING_REFRESH_TOKEN', message: 'Refresh token missing.' },
      });
      return;
    }

    const result = await rotateRefreshToken(incomingToken, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
    const csrfToken = setAuthCookies(res, result.accessToken, result.refreshToken);
    res.json({
      success: true,
      data: {
        user: result.user,
        csrfToken,
      },
    });
  } catch (err) {
    clearAuthCookies(res);
    next(err);
  }
});

authRouter.post('/logout', async (req, res, next) => {
  try {
    const incomingToken = req.cookies?.[env.REFRESH_COOKIE_NAME];
    await revokeSessionByRefreshToken(
      typeof incomingToken === 'string' ? incomingToken : undefined,
      req.ip
    );
    clearAuthCookies(res);
    res.json({ success: true, data: { message: 'Signed out.' } });
  } catch (err) {
    next(err);
  }
});

authRouter.post(
  '/forgot-password',
  rateLimit({ keyPrefix: 'auth-forgot-password', windowSeconds: 900, maxRequests: 10 }),
  validateBody(forgotPasswordSchema),
  async (req, res, next) => {
    try {
      await requestPasswordReset(req.body, req.ip);
      res.json({
        success: true,
        data: {
          message: 'If an active account exists for this email, a password reset OTP has been queued.',
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  '/reset-password',
  rateLimit({ keyPrefix: 'auth-reset-password', windowSeconds: 900, maxRequests: 15 }),
  validateBody(resetPasswordSchema),
  async (req, res, next) => {
    try {
      await resetPasswordWithOtp(req.body, req.ip);
      clearAuthCookies(res);
      res.json({
        success: true,
        data: { message: 'Password has been reset. Please sign in with your new password.' },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await getCurrentUser(req.user!.id);
    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
});

// Phase 1A RBAC probe endpoints confirming strict 3-role isolation
authRouter.get('/rbac/super-admin', authenticate, authorize('SUPER_ADMIN'), (_req, res) => {
  res.json({ success: true, data: { role: 'SUPER_ADMIN' } });
});

authRouter.get('/rbac/tpo', authenticate, authorize('TPO'), (_req, res) => {
  res.json({ success: true, data: { role: 'TPO' } });
});

authRouter.get('/rbac/student', authenticate, authorize('STUDENT'), (_req, res) => {
  res.json({ success: true, data: { role: 'STUDENT' } });
});
