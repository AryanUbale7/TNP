import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import {
  getContentVisibilityMode,
  setContentVisibilityMode,
} from '../announcements/announcements.service.js';
import { setVisibilitySchema } from '../announcements/announcements.schemas.js';
import {
  createAllowedDomainSchema,
  createTpoSchema,
  updateAllowedDomainSchema,
  updateTpoSchema,
} from './admin.schemas.js';
import {
  createAllowedDomain,
  createTpoAccount,
  listAllowedDomains,
  listAuditLogs,
  listTpoAccounts,
  revokeTpoSessions,
  updateAllowedDomain,
  updateTpoAccount,
} from './admin.service.js';

export const adminRouter = Router();

// All /api/v1/admin/* routes are strictly restricted to SUPER_ADMIN
adminRouter.use(authenticate, authorize('SUPER_ADMIN'));

adminRouter.get('/tpos', async (_req, res, next) => {
  try {
    const tpos = await listTpoAccounts();
    res.json({ success: true, data: { tpos } });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/tpos', validateBody(createTpoSchema), async (req, res, next) => {
  try {
    const tpo = await createTpoAccount(req.body, req.user!.id, req.ip);
    res.status(201).json({ success: true, data: { tpo } });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/tpos/:id', validateBody(updateTpoSchema), async (req, res, next) => {
  try {
    const tpo = await updateTpoAccount(req.params.id, req.body, req.user!.id, req.ip);
    res.json({ success: true, data: { tpo } });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/tpos/:id/revoke-sessions', async (req, res, next) => {
  try {
    const result = await revokeTpoSessions(req.params.id, req.user!.id, req.ip);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/allowed-domains', async (_req, res, next) => {
  try {
    const domains = await listAllowedDomains();
    res.json({ success: true, data: { domains } });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/allowed-domains',
  validateBody(createAllowedDomainSchema),
  async (req, res, next) => {
    try {
      const domain = await createAllowedDomain(req.body, req.user!.id, req.ip);
      res.status(201).json({ success: true, data: { domain } });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.patch(
  '/allowed-domains/:id',
  validateBody(updateAllowedDomainSchema),
  async (req, res, next) => {
    try {
      const domain = await updateAllowedDomain(req.params.id, req.body, req.user!.id, req.ip);
      res.json({ success: true, data: { domain } });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.get('/audit-logs', async (req, res, next) => {
  try {
    const limit = Number(req.query.limit ?? 50);
    const logs = await listAuditLogs(Number.isFinite(limit) ? limit : 50);
    res.json({ success: true, data: { logs } });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/settings/visibility', async (_req, res, next) => {
  try {
    const mode = await getContentVisibilityMode();
    res.json({ success: true, data: { mode } });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch(
  '/settings/visibility',
  validateBody(setVisibilitySchema),
  async (req, res, next) => {
    try {
      const mode = await setContentVisibilityMode(req.body.mode, req.user!.id, req.ip);
      res.json({ success: true, data: { mode } });
    } catch (err) {
      next(err);
    }
  }
);
