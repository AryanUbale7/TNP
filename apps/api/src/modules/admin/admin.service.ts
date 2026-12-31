import {
  DEFAULT_TPO_PERMISSIONS,
  TPO_PERMISSION_KEYS,
  type TpoPermissions,
} from '@tnp/shared';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { hashPassword } from '../../lib/security.js';
import type {
  CreateAllowedDomainInput,
  CreateTpoInput,
  UpdateAllowedDomainInput,
  UpdateTpoInput,
} from './admin.schemas.js';

function tpoPermSettingKey(userId: string): string {
  return `tpo_permissions:${userId}`;
}

export function normalizeTpoPermissions(raw: unknown): TpoPermissions {
  const result: TpoPermissions = { ...DEFAULT_TPO_PERMISSIONS };
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    for (const key of TPO_PERMISSION_KEYS) {
      if (typeof obj[key] === 'boolean') {
        result[key] = obj[key];
      }
    }
  }
  return result;
}

export async function getTpoPermissions(userId: string): Promise<TpoPermissions> {
  const setting = await prisma.portalSetting.findUnique({
    where: { key: tpoPermSettingKey(userId) },
  });
  return normalizeTpoPermissions(setting?.value);
}

export async function listTpoAccounts() {
  const tpos = await prisma.user.findMany({
    where: { role: 'TPO' },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });

  const keys = tpos.map((t) => tpoPermSettingKey(t.id));
  const settings = keys.length
    ? await prisma.portalSetting.findMany({ where: { key: { in: keys } } })
    : [];
  const settingsMap = new Map(settings.map((s) => [s.key, s.value]));

  return tpos.map((t) => ({
    ...t,
    permissions: normalizeTpoPermissions(settingsMap.get(tpoPermSettingKey(t.id))),
  }));
}

export async function createTpoAccount(
  input: CreateTpoInput,
  actorId: string,
  ipAddress?: string
) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
  }

  const passwordHash = await hashPassword(input.password);
  const permissions = normalizeTpoPermissions(input.permissions);

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        role: 'TPO',
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    await tx.portalSetting.create({
      data: {
        key: tpoPermSettingKey(user.id),
        value: permissions,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        actorRole: 'SUPER_ADMIN',
        action: 'TPO_CREATED',
        entityType: 'User',
        entityId: user.id,
        ipAddress,
        metadata: { email: user.email, permissions },
      },
    });

    return user;
  });

  return { ...created, permissions };
}

export async function updateTpoAccount(
  tpoId: string,
  input: UpdateTpoInput,
  actorId: string,
  ipAddress?: string
) {
  const target = await prisma.user.findUnique({ where: { id: tpoId } });
  if (!target || target.role !== 'TPO') {
    throw new AppError(404, 'TPO_NOT_FOUND', 'TPO account not found.');
  }

  const currentPerms = await getTpoPermissions(tpoId);
  const nextPerms = input.permissions
    ? normalizeTpoPermissions({ ...currentPerms, ...input.permissions })
    : currentPerms;

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: tpoId },
      data: {
        ...(input.status ? { status: input.status } : {}),
      },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    if (input.status === 'SUSPENDED') {
      await tx.authSession.updateMany({
        where: { userId: tpoId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    if (input.permissions) {
      await tx.portalSetting.upsert({
        where: { key: tpoPermSettingKey(tpoId) },
        create: { key: tpoPermSettingKey(tpoId), value: nextPerms },
        update: { value: nextPerms },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId,
        actorRole: 'SUPER_ADMIN',
        action: 'TPO_UPDATED',
        entityType: 'User',
        entityId: tpoId,
        ipAddress,
        metadata: { status: user.status, permissions: nextPerms },
      },
    });

    return user;
  });

  return { ...updated, permissions: nextPerms };
}

export async function revokeTpoSessions(tpoId: string, actorId: string, ipAddress?: string) {
  const target = await prisma.user.findUnique({ where: { id: tpoId } });
  if (!target || target.role !== 'TPO') {
    throw new AppError(404, 'TPO_NOT_FOUND', 'TPO account not found.');
  }

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.authSession.updateMany({
      where: { userId: tpoId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        actorRole: 'SUPER_ADMIN',
        action: 'TPO_SESSIONS_REVOKED',
        entityType: 'User',
        entityId: tpoId,
        ipAddress,
        metadata: { revokedCount: updated.count },
      },
    });

    return updated.count;
  });

  return { revokedCount: result };
}

export async function listAllowedDomains() {
  return prisma.allowedEmailDomain.findMany({
    orderBy: { domain: 'asc' },
  });
}

export async function createAllowedDomain(
  input: CreateAllowedDomainInput,
  actorId: string,
  ipAddress?: string
) {
  const existing = await prisma.allowedEmailDomain.findUnique({
    where: { domain: input.domain },
  });
  if (existing) {
    throw new AppError(409, 'DOMAIN_EXISTS', 'This domain is already configured.');
  }

  return prisma.$transaction(async (tx) => {
    const domain = await tx.allowedEmailDomain.create({
      data: {
        domain: input.domain,
        isActive: input.isActive,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        actorRole: 'SUPER_ADMIN',
        action: 'ALLOWED_DOMAIN_CREATED',
        entityType: 'AllowedEmailDomain',
        entityId: domain.id,
        ipAddress,
        metadata: { domain: domain.domain, isActive: domain.isActive },
      },
    });

    return domain;
  });
}

export async function updateAllowedDomain(
  id: string,
  input: UpdateAllowedDomainInput,
  actorId: string,
  ipAddress?: string
) {
  const existing = await prisma.allowedEmailDomain.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'DOMAIN_NOT_FOUND', 'Allowed email domain not found.');
  }

  return prisma.$transaction(async (tx) => {
    const domain = await tx.allowedEmailDomain.update({
      where: { id },
      data: { isActive: input.isActive },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        actorRole: 'SUPER_ADMIN',
        action: 'ALLOWED_DOMAIN_UPDATED',
        entityType: 'AllowedEmailDomain',
        entityId: domain.id,
        ipAddress,
        metadata: { domain: domain.domain, isActive: domain.isActive },
      },
    });

    return domain;
  });
}

export async function listAuditLogs(limit = 50) {
  return prisma.auditLog.findMany({
    take: Math.min(Math.max(limit, 1), 100),
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      actorId: true,
      actorRole: true,
      action: true,
      entityType: true,
      entityId: true,
      metadata: true,
      ipAddress: true,
      createdAt: true,
    },
  });
}
