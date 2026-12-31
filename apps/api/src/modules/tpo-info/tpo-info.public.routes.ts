import { Router, type NextFunction, type Request, type Response } from 'express';
import { AppError } from '../../lib/errors.js';
import { optionalAuthenticate } from '../../middleware/auth.js';
import { getContentVisibilityMode } from '../announcements/announcements.service.js';
import {
  listPublicDepartmentMembers,
  listPublicHigherEd,
  listPublicRules,
  listPublicTrainings,
} from './tpo-info.service.js';

export const publicTpoInfoRouter = Router();

async function enforceVisibility(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const mode = await getContentVisibilityMode();
    if (mode === 'AUTHENTICATED_ONLY' && !req.user) {
      next(new AppError(401, 'AUTH_REQUIRED_FOR_CONTENT', 'Please sign in to view this content.'));
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
}

const visibilityGuard = [optionalAuthenticate, enforceVisibility] as const;

publicTpoInfoRouter.get('/department-structure', ...visibilityGuard, async (_req, res, next) => {
  try {
    const items = await listPublicDepartmentMembers();
    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

publicTpoInfoRouter.get('/rules', ...visibilityGuard, async (_req, res, next) => {
  try {
    const items = await listPublicRules();
    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

publicTpoInfoRouter.get('/trainings', ...visibilityGuard, async (req, res, next) => {
  try {
    const cat = req.query.category;
    const category =
      cat === 'TECHNICAL' || cat === 'NON_TECHNICAL' || cat === 'WORKSHOP' || cat === 'SEMINAR'
        ? cat
        : undefined;

    if (cat !== undefined && category === undefined) {
      throw new AppError(400, 'INVALID_CATEGORY', 'Invalid training category filter.');
    }

    const items = await listPublicTrainings(category);
    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

publicTpoInfoRouter.get('/higher-education', ...visibilityGuard, async (_req, res, next) => {
  try {
    const data = await listPublicHigherEd();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});
