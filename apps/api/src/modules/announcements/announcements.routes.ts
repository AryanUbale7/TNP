import { Router } from 'express';
import { AppError } from '../../lib/errors.js';
import { optionalAuthenticate } from '../../middleware/auth.js';
import {
  getActiveAnnouncementById,
  getActiveTickerAnnouncements,
  getContentVisibilityMode,
  listActiveAnnouncements,
} from './announcements.service.js';

export const publicAnnouncementsRouter = Router();

// Always public for homepage announcement ticker
publicAnnouncementsRouter.get('/ticker', async (_req, res, next) => {
  try {
    const items = await getActiveTickerAnnouncements();
    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

// Exposes current configurable visibility mode for UI gating
publicAnnouncementsRouter.get('/visibility', optionalAuthenticate, async (req, res, next) => {
  try {
    const mode = await getContentVisibilityMode();
    res.json({
      success: true,
      data: {
        mode,
        authenticated: Boolean(req.user),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Listing respects configurable visibility (PUBLIC | AUTHENTICATED_ONLY)
publicAnnouncementsRouter.get('/', optionalAuthenticate, async (req, res, next) => {
  try {
    const mode = await getContentVisibilityMode();
    if (mode === 'AUTHENTICATED_ONLY' && !req.user) {
      throw new AppError(
        401,
        'AUTH_REQUIRED_FOR_CONTENT',
        'Please sign in to view full announcements.'
      );
    }

    const page = Math.max(1, Number(req.query.page ?? 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 12) || 12));
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;

    const { items, total } = await listActiveAnnouncements({ search, page, limit });
    res.json({
      success: true,
      data: { items },
      meta: { page, limit, total },
    });
  } catch (err) {
    next(err);
  }
});

// Detail view respects configurable visibility (PUBLIC | AUTHENTICATED_ONLY)
publicAnnouncementsRouter.get('/:id', optionalAuthenticate, async (req, res, next) => {
  try {
    const mode = await getContentVisibilityMode();
    if (mode === 'AUTHENTICATED_ONLY' && !req.user) {
      throw new AppError(
        401,
        'AUTH_REQUIRED_FOR_CONTENT',
        'Please sign in to view announcement details.'
      );
    }

    const item = await getActiveAnnouncementById(req.params.id);
    res.json({ success: true, data: { item } });
  } catch (err) {
    next(err);
  }
});
