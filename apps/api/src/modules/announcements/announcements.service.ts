import type { ContentVisibilityMode, UserRole } from '@tnp/shared';
import type { Prisma } from '@prisma/client';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { redis } from '../../lib/redis.js';
import type {
  CreateAnnouncementInput,
  UpdateAnnouncementInput,
} from './announcements.schemas.js';

const TICKER_CACHE_KEY = 'cache:ticker:active';
const TICKER_CACHE_TTL_SECONDS = 120;
const VISIBILITY_SETTING_KEY = 'content_visibility';

async function invalidateTickerCache(): Promise<void> {
  try {
    await redis.del(TICKER_CACHE_KEY);
  } catch (err) {
    logger.warn({ err }, 'Failed to invalidate ticker cache');
  }
}

function activeAnnouncementWhere(now: Date): Prisma.AnnouncementWhereInput {
  return {
    status: 'PUBLISHED',
    AND: [
      { OR: [{ publishAt: null }, { publishAt: { lte: now } }] },
      { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
    ],
  };
}

export async function getContentVisibilityMode(): Promise<ContentVisibilityMode> {
  const setting = await prisma.portalSetting.findUnique({
    where: { key: VISIBILITY_SETTING_KEY },
  });
  const val = (setting?.value as { mode?: string } | null)?.mode;
  if (val === 'PUBLIC' || val === 'AUTHENTICATED_ONLY') {
    return val;
  }
  return env.CONTENT_VISIBILITY_DEFAULT;
}

export async function setContentVisibilityMode(
  mode: ContentVisibilityMode,
  actorId: string,
  ipAddress?: string
): Promise<ContentVisibilityMode> {
  await prisma.$transaction(async (tx) => {
    await tx.portalSetting.upsert({
      where: { key: VISIBILITY_SETTING_KEY },
      create: { key: VISIBILITY_SETTING_KEY, value: { mode } },
      update: { value: { mode } },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        actorRole: 'SUPER_ADMIN',
        action: 'CONTENT_VISIBILITY_UPDATED',
        entityType: 'PortalSetting',
        entityId: VISIBILITY_SETTING_KEY,
        ipAddress,
        metadata: { mode },
      },
    });
  });

  return mode;
}

export async function getActiveTickerAnnouncements() {
  try {
    const cached = await redis.get(TICKER_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as Array<{ expiresAt: string | null }>;
      const nowMs = Date.now();
      // Filter out any item that expired since caching
      return parsed.filter((item) => !item.expiresAt || new Date(item.expiresAt).getTime() > nowMs);
    }
  } catch (err) {
    logger.warn({ err }, 'Ticker cache read failed');
  }

  const now = new Date();
  const items = await prisma.announcement.findMany({
    where: activeAnnouncementWhere(now),
    orderBy: [{ priority: 'desc' }, { publishAt: 'desc' }, { createdAt: 'desc' }],
    take: 20,
    select: {
      id: true,
      title: true,
      externalUrl: true,
      priority: true,
      publishAt: true,
      expiresAt: true,
      createdAt: true,
    },
  });

  try {
    await redis.set(TICKER_CACHE_KEY, JSON.stringify(items), 'EX', TICKER_CACHE_TTL_SECONDS);
  } catch (err) {
    logger.warn({ err }, 'Ticker cache write failed');
  }

  return items;
}

export async function listActiveAnnouncements(params: {
  search?: string;
  page: number;
  limit: number;
}) {
  const now = new Date();
  const where: Prisma.AnnouncementWhereInput = {
    ...activeAnnouncementWhere(now),
    ...(params.search
      ? {
          OR: [
            { title: { contains: params.search, mode: 'insensitive' } },
            { body: { contains: params.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (params.page - 1) * params.limit;
  const [items, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      orderBy: [{ priority: 'desc' }, { publishAt: 'desc' }, { createdAt: 'desc' }],
      skip,
      take: params.limit,
      select: {
        id: true,
        title: true,
        body: true,
        externalUrl: true,
        priority: true,
        publishAt: true,
        expiresAt: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.announcement.count({ where }),
  ]);

  return { items, total };
}

export async function getActiveAnnouncementById(id: string) {
  const now = new Date();
  const item = await prisma.announcement.findFirst({
    where: {
      id,
      ...activeAnnouncementWhere(now),
    },
    select: {
      id: true,
      title: true,
      body: true,
      externalUrl: true,
      priority: true,
      publishAt: true,
      expiresAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!item) {
    throw new AppError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found or expired.');
  }

  return item;
}

export async function listManagedAnnouncements(params: {
  status?: 'DRAFT' | 'PUBLISHED' | 'DEACTIVATED';
  page: number;
  limit: number;
}) {
  const where: Prisma.AnnouncementWhereInput = params.status ? { status: params.status } : {};
  const skip = (params.page - 1) * params.limit;

  const [items, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }],
      skip,
      take: params.limit,
      include: {
        createdBy: { select: { id: true, email: true, role: true } },
      },
    }),
    prisma.announcement.count({ where }),
  ]);

  return { items, total };
}

export async function createAnnouncement(
  input: CreateAnnouncementInput,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const now = new Date();
  const publishAt =
    input.status === 'PUBLISHED' && !input.publishAt ? now : (input.publishAt ?? null);

  const created = await prisma.$transaction(async (tx) => {
    const item = await tx.announcement.create({
      data: {
        title: input.title,
        body: input.body,
        externalUrl: input.externalUrl,
        priority: input.priority,
        status: input.status,
        publishAt,
        expiresAt: input.expiresAt ?? null,
        createdById: actorId,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'ANNOUNCEMENT_CREATED',
        entityType: 'Announcement',
        entityId: item.id,
        ipAddress,
        metadata: { title: item.title, status: item.status },
      },
    });

    return item;
  });

  await invalidateTickerCache();
  return created;
}

export async function updateAnnouncement(
  id: string,
  input: UpdateAnnouncementInput,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found.');
  }

  const nextPublishAt = input.publishAt !== undefined ? input.publishAt : existing.publishAt;
  const nextExpiresAt = input.expiresAt !== undefined ? input.expiresAt : existing.expiresAt;
  if (nextPublishAt && nextExpiresAt && nextExpiresAt <= nextPublishAt) {
    throw new AppError(400, 'INVALID_DATES', 'Expiry date must be after publish date.');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const item = await tx.announcement.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.body !== undefined ? { body: input.body } : {}),
        ...(input.externalUrl !== undefined ? { externalUrl: input.externalUrl } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.publishAt !== undefined ? { publishAt: input.publishAt } : {}),
        ...(input.expiresAt !== undefined ? { expiresAt: input.expiresAt } : {}),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'ANNOUNCEMENT_UPDATED',
        entityType: 'Announcement',
        entityId: item.id,
        ipAddress,
        metadata: { title: item.title },
      },
    });

    return item;
  });

  await invalidateTickerCache();
  return updated;
}

export async function setAnnouncementStatus(
  id: string,
  status: 'PUBLISHED' | 'DRAFT' | 'DEACTIVATED',
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found.');
  }

  const actionMap = {
    PUBLISHED: 'ANNOUNCEMENT_PUBLISHED',
    DRAFT: 'ANNOUNCEMENT_UNPUBLISHED',
    DEACTIVATED: 'ANNOUNCEMENT_DEACTIVATED',
  } as const;

  const updated = await prisma.$transaction(async (tx) => {
    const item = await tx.announcement.update({
      where: { id },
      data: {
        status,
        ...(status === 'PUBLISHED' && !existing.publishAt ? { publishAt: new Date() } : {}),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: actionMap[status],
        entityType: 'Announcement',
        entityId: item.id,
        ipAddress,
        metadata: { status },
      },
    });

    return item;
  });

  await invalidateTickerCache();
  return updated;
}

export async function deleteAnnouncement(
  id: string,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found.');
  }

  await prisma.$transaction(async (tx) => {
    await tx.announcement.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'ANNOUNCEMENT_DELETED',
        entityType: 'Announcement',
        entityId: id,
        ipAddress,
        metadata: { title: existing.title },
      },
    });
  });

  await invalidateTickerCache();
}
