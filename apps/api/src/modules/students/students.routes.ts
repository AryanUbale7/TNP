import { Router } from 'express';
import { AppError } from '../../lib/errors.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { updateStudentProfileSchema } from './students.schemas.js';
import {
  getStudentProfileByUserId,
  updateStudentProfileByUserId,
} from './students.service.js';

export const studentsRouter = Router();

// Strictly STUDENT role only — NO POST /students manual creation endpoint.
const studentGuard = [authenticate, authorize('STUDENT')] as const;

studentsRouter.get('/me/profile', ...studentGuard, async (req, res, next) => {
  try {
    const data = await getStudentProfileByUserId(req.user!.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

studentsRouter.patch(
  '/me/profile',
  ...studentGuard,
  validateBody(updateStudentProfileSchema),
  async (req, res, next) => {
    try {
      const profile = await updateStudentProfileByUserId(req.user!.id, req.body, req.ip);
      res.json({ success: true, data: { profile } });
    } catch (err) {
      next(err);
    }
  }
);

// Explicit ownership-checked parameterized routes to prevent cross-student access
studentsRouter.get('/:userId/profile', ...studentGuard, async (req, res, next) => {
  try {
    if (req.params.userId !== req.user!.id) {
      throw new AppError(
        403,
        'CROSS_USER_ACCESS_DENIED',
        'You can only view your own student profile.'
      );
    }
    const data = await getStudentProfileByUserId(req.user!.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

studentsRouter.patch(
  '/:userId/profile',
  ...studentGuard,
  validateBody(updateStudentProfileSchema),
  async (req, res, next) => {
    try {
      if (req.params.userId !== req.user!.id) {
        throw new AppError(
          403,
          'CROSS_USER_ACCESS_DENIED',
          'You can only edit your own student profile.'
        );
      }
      const profile = await updateStudentProfileByUserId(req.user!.id, req.body, req.ip);
      res.json({ success: true, data: { profile } });
    } catch (err) {
      next(err);
    }
  }
);
