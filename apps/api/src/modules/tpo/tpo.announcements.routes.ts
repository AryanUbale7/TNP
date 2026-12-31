import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import {
  createAnnouncementSchema,
  updateAnnouncementSchema,
} from '../announcements/announcements.schemas.js';
import {
  createAnnouncement,
  deleteAnnouncement,
  listManagedAnnouncements,
  setAnnouncementStatus,
  updateAnnouncement,
} from '../announcements/announcements.service.js';
import { requireTpoPermission } from './tpo.routes.js';

export const tpoAnnouncementsRouter = Router();

tpoAnnouncementsRouter.use(authenticate, requireTpoPermission('canManageAnnouncements'));

tpoAnnouncementsRouter.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page ?? 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20) || 20));
    const statusParam = req.query.status;
    const status =
      statusParam === 'DRAFT' || statusParam === 'PUBLISHED' || statusParam === 'DEACTIVATED'
        ? statusParam
        : undefined;

    const { items, total } = await listManagedAnnouncements({ status, page, limit });
    res.json({
      success: true,
      data: { items },
      meta: { page, limit, total },
    });
  } catch (err) {
    next(err);
  }
});

tpoAnnouncementsRouter.post('/', validateBody(createAnnouncementSchema), async (req, res, next) => {
  try {
    const item = await createAnnouncement(req.body, req.user!.id, req.user!.role, req.ip);
    res.status(201).json({ success: true, data: { item } });
  } catch (err) {
    next(err);
  }
});

tpoAnnouncementsRouter.patch(
  '/:id',
  validateBody(updateAnnouncementSchema),
  async (req, res, next) => {
    try {
      const item = await updateAnnouncement(
        req.params.id,
        req.body,
        req.user!.id,
        req.user!.role,
        req.ip
      );
      res.json({ success: true, data: { item } });
    } catch (err) {
      next(err);
    }
  }
);

tpoAnnouncementsRouter.post('/:id/publish', async (req, res, next) => {
  try {
    const item = await setAnnouncementStatus(
      req.params.id,
      'PUBLISHED',
      req.user!.id,
      req.user!.role,
      req.ip
    );
    res.json({ success: true, data: { item } });
  } catch (err) {
    next(err);
  }
});

tpoAnnouncementsRouter.post('/:id/unpublish', async (req, res, next) => {
  try {
    const item = await setAnnouncementStatus(
      req.params.id,
      'DRAFT',
      req.user!.id,
      req.user!.role,
      req.ip
    );
    res.json({ success: true, data: { item } });
  } catch (err) {
    next(err);
  }
});

tpoAnnouncementsRouter.post('/:id/deactivate', async (req, res, next) => {
  try {
    const item = await setAnnouncementStatus(
      req.params.id,
      'DEACTIVATED',
      req.user!.id,
      req.user!.role,
      req.ip
    );
    res.json({ success: true, data: { item } });
  } catch (err) {
    next(err);
  }
});

tpoAnnouncementsRouter.delete('/:id', async (req, res, next) => {
  try {
    await deleteAnnouncement(req.params.id, req.user!.id, req.user!.role, req.ip);
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});
