import { Router, type NextFunction, type Request, type Response } from 'express';
import type { TpoPermissionKey } from '@tnp/shared';
import { AppError } from '../../lib/errors.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { getTpoPermissions } from '../admin/admin.service.js';
import { getTpoOverview } from '../tpo-info/tpo-info.service.js';

export const tpoRouter = Router();

export function requireTpoPermission(permission: TpoPermissionKey) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required.'));
        return;
      }
      if (req.user.role === 'SUPER_ADMIN') {
        next();
        return;
      }
      if (req.user.role !== 'TPO') {
        next(new AppError(403, 'FORBIDDEN', 'TPO role required.'));
        return;
      }

      const perms = await getTpoPermissions(req.user.id);
      if (!perms[permission]) {
        next(
          new AppError(
            403,
            'PERMISSION_DENIED',
            `Your TPO account does not have permission: ${permission}`
          )
        );
        return;
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

tpoRouter.use(authenticate, authorize('TPO'));

tpoRouter.get('/overview', async (req, res, next) => {
  try {
    const overview = await getTpoOverview(req.user!.id);
    res.json({ success: true, data: overview });
  } catch (err) {
    next(err);
  }
});

tpoRouter.get('/permissions', async (req, res, next) => {
  try {
    const permissions = await getTpoPermissions(req.user!.id);
    res.json({ success: true, data: { permissions } });
  } catch (err) {
    next(err);
  }
});

tpoRouter.get(
  '/announcements-access-check',
  requireTpoPermission('canManageAnnouncements'),
  (_req, res) => {
    res.json({ success: true, data: { allowed: true, permission: 'canManageAnnouncements' } });
  }
);
