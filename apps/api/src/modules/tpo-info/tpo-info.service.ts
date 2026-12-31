import type { UserRole } from '@tnp/shared';
import type { z } from 'zod';
import { AppError } from '../../lib/errors.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { redis } from '../../lib/redis.js';
import { getTpoPermissions } from '../admin/admin.service.js';
import type {
  createDepartmentMemberSchema,
  createHigherEdResourceSchema,
  createRuleDocumentSchema,
  createTrainingProgramSchema,
  createTrainingResourceSchema,
  updateDepartmentMemberSchema,
  updateHigherEdResourceSchema,
  updateRuleDocumentSchema,
  updateTrainingProgramSchema,
} from './tpo-info.schemas.js';

const CACHE_TTL = 120;
const STRUCTURE_CACHE_KEY = 'cache:structure:active';
const RULES_CACHE_KEY = 'cache:rules:published';
const HIGHER_ED_CACHE_KEY = 'cache:higher_ed:published';
const HIGHER_ED_PLACEHOLDERS_KEY = 'higher_ed_placeholders';

async function invalidateCacheKey(key: string): Promise<void> {
  try {
    await redis.del(key);
  } catch (err) {
    logger.warn({ err, key }, 'Failed to invalidate Redis cache key');
  }
}

async function readCache<T>(key: string): Promise<T | null> {
  try {
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch (err) {
    logger.warn({ err, key }, 'Failed to read Redis cache key');
    return null;
  }
}

async function writeCache(key: string, value: unknown): Promise<void> {
  try {
    await redis.set(key, JSON.stringify(value), 'EX', CACHE_TTL);
  } catch (err) {
    logger.warn({ err, key }, 'Failed to write Redis cache key');
  }
}

// =============================================================================
// TPO Overview (Permission-Filtered Live Counts)
// =============================================================================
export async function getTpoOverview(userId: string) {
  const permissions = await getTpoPermissions(userId);

  const [announcements, departmentStructure, rules, trainings, higherEd] = await Promise.all([
    permissions.canManageAnnouncements
      ? Promise.all([
          prisma.announcement.count({ where: { status: 'PUBLISHED' } }),
          prisma.announcement.count({ where: { status: 'DRAFT' } }),
        ]).then(([published, draft]) => ({ allowed: true, published, draft }))
      : Promise.resolve({ allowed: false }),
    permissions.canManageDepartmentStructure
      ? Promise.all([
          prisma.departmentMember.count({ where: { isActive: true } }),
          prisma.departmentMember.count({ where: { isActive: false } }),
        ]).then(([active, inactive]) => ({ allowed: true, active, inactive }))
      : Promise.resolve({ allowed: false }),
    permissions.canManageRules
      ? Promise.all([
          prisma.ruleDocument.count({ where: { isPublished: true } }),
          prisma.ruleDocument.count({ where: { isPublished: false } }),
        ]).then(([published, draft]) => ({ allowed: true, published, draft }))
      : Promise.resolve({ allowed: false }),
    permissions.canManageTrainings
      ? Promise.all([
          prisma.trainingProgram.count({ where: { status: 'PUBLISHED' } }),
          prisma.trainingProgram.count({ where: { status: 'DRAFT' } }),
          prisma.trainingProgram.count({ where: { status: 'ARCHIVED' } }),
        ]).then(([published, draft, archived]) => ({ allowed: true, published, draft, archived }))
      : Promise.resolve({ allowed: false }),
    permissions.canManageHigherEd
      ? Promise.all([
          prisma.higherEdResource.count({ where: { isPublished: true } }),
          prisma.higherEdResource.count({ where: { isPublished: false } }),
        ]).then(([published, draft]) => ({ allowed: true, published, draft }))
      : Promise.resolve({ allowed: false }),
  ]);

  return {
    permissions,
    modules: {
      announcements,
      departmentStructure,
      rules,
      trainings,
      higherEd,
    },
  };
}

// =============================================================================
// 1. T&P Department Structure
// =============================================================================
export async function listPublicDepartmentMembers() {
  const cached = await readCache<unknown[]>(STRUCTURE_CACHE_KEY);
  if (cached) return cached;

  const items = await prisma.departmentMember.findMany({
    where: { isActive: true },
    orderBy: [{ tierOrder: 'asc' }, { sortOrder: 'asc' }, { fullName: 'asc' }],
    select: {
      id: true,
      fullName: true,
      designation: true,
      departmentLabel: true,
      email: true,
      phone: true,
      tierOrder: true,
      sortOrder: true,
    },
  });

  await writeCache(STRUCTURE_CACHE_KEY, items);
  return items;
}

export async function listManagedDepartmentMembers() {
  return prisma.departmentMember.findMany({
    orderBy: [{ tierOrder: 'asc' }, { sortOrder: 'asc' }, { fullName: 'asc' }],
  });
}

export async function createDepartmentMember(
  input: z.infer<typeof createDepartmentMemberSchema>,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const created = await prisma.$transaction(async (tx) => {
    const member = await tx.departmentMember.create({ data: input });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'DEPARTMENT_MEMBER_CREATED',
        entityType: 'DepartmentMember',
        entityId: member.id,
        ipAddress,
        metadata: { fullName: member.fullName, designation: member.designation },
      },
    });
    return member;
  });

  await invalidateCacheKey(STRUCTURE_CACHE_KEY);
  return created;
}

export async function updateDepartmentMember(
  id: string,
  input: z.infer<typeof updateDepartmentMemberSchema>,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const existing = await prisma.departmentMember.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'MEMBER_NOT_FOUND', 'Department member not found.');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const member = await tx.departmentMember.update({ where: { id }, data: input });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'DEPARTMENT_MEMBER_UPDATED',
        entityType: 'DepartmentMember',
        entityId: member.id,
        ipAddress,
        metadata: { isActive: member.isActive },
      },
    });
    return member;
  });

  await invalidateCacheKey(STRUCTURE_CACHE_KEY);
  return updated;
}

export async function deleteDepartmentMember(
  id: string,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const existing = await prisma.departmentMember.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'MEMBER_NOT_FOUND', 'Department member not found.');
  }

  await prisma.$transaction(async (tx) => {
    await tx.departmentMember.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'DEPARTMENT_MEMBER_DELETED',
        entityType: 'DepartmentMember',
        entityId: id,
        ipAddress,
        metadata: { fullName: existing.fullName },
      },
    });
  });

  await invalidateCacheKey(STRUCTURE_CACHE_KEY);
}

// =============================================================================
// 2. Rules & Regulations
// =============================================================================
export async function listPublicRules() {
  const cached = await readCache<unknown[]>(RULES_CACHE_KEY);
  if (cached) return cached;

  const items = await prisma.ruleDocument.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: 'asc' }, { effectiveDate: 'desc' }, { updatedAt: 'desc' }],
    select: {
      id: true,
      title: true,
      category: true,
      content: true,
      effectiveDate: true,
      sortOrder: true,
      updatedAt: true,
    },
  });

  await writeCache(RULES_CACHE_KEY, items);
  return items;
}

export async function listManagedRules() {
  return prisma.ruleDocument.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
  });
}

export async function createRuleDocument(
  input: z.infer<typeof createRuleDocumentSchema>,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const created = await prisma.$transaction(async (tx) => {
    const rule = await tx.ruleDocument.create({ data: input });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'RULE_CREATED',
        entityType: 'RuleDocument',
        entityId: rule.id,
        ipAddress,
        metadata: { title: rule.title, isPublished: rule.isPublished },
      },
    });
    return rule;
  });

  await invalidateCacheKey(RULES_CACHE_KEY);
  return created;
}

export async function updateRuleDocument(
  id: string,
  input: z.infer<typeof updateRuleDocumentSchema>,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const existing = await prisma.ruleDocument.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'RULE_NOT_FOUND', 'Rule document not found.');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const rule = await tx.ruleDocument.update({ where: { id }, data: input });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'RULE_UPDATED',
        entityType: 'RuleDocument',
        entityId: rule.id,
        ipAddress,
        metadata: { title: rule.title, isPublished: rule.isPublished },
      },
    });
    return rule;
  });

  await invalidateCacheKey(RULES_CACHE_KEY);
  return updated;
}

export async function setRulePublished(
  id: string,
  isPublished: boolean,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const existing = await prisma.ruleDocument.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'RULE_NOT_FOUND', 'Rule document not found.');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const rule = await tx.ruleDocument.update({ where: { id }, data: { isPublished } });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: isPublished ? 'RULE_PUBLISHED' : 'RULE_UNPUBLISHED',
        entityType: 'RuleDocument',
        entityId: rule.id,
        ipAddress,
      },
    });
    return rule;
  });

  await invalidateCacheKey(RULES_CACHE_KEY);
  return updated;
}

export async function deleteRuleDocument(
  id: string,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const existing = await prisma.ruleDocument.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'RULE_NOT_FOUND', 'Rule document not found.');
  }

  await prisma.$transaction(async (tx) => {
    await tx.ruleDocument.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'RULE_DELETED',
        entityType: 'RuleDocument',
        entityId: id,
        ipAddress,
        metadata: { title: existing.title },
      },
    });
  });

  await invalidateCacheKey(RULES_CACHE_KEY);
}

// =============================================================================
// 3. Training & Skill Development
// =============================================================================
export async function listPublicTrainings(
  category?: 'TECHNICAL' | 'NON_TECHNICAL' | 'WORKSHOP' | 'SEMINAR'
) {
  return prisma.trainingProgram.findMany({
    where: {
      status: 'PUBLISHED',
      ...(category ? { category } : {}),
    },
    orderBy: [{ eventDate: 'asc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      title: true,
      category: true,
      description: true,
      speaker: true,
      venueOrLink: true,
      eventDate: true,
      resources: {
        select: {
          id: true,
          title: true,
          urlOrKey: true,
          resourceType: true,
        },
      },
    },
  });
}

export async function listManagedTrainings() {
  return prisma.trainingProgram.findMany({
    orderBy: [{ createdAt: 'desc' }],
    include: {
      resources: true,
    },
  });
}

export async function createTrainingProgram(
  input: z.infer<typeof createTrainingProgramSchema>,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  return prisma.$transaction(async (tx) => {
    const program = await tx.trainingProgram.create({
      data: input,
      include: { resources: true },
    });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'TRAINING_CREATED',
        entityType: 'TrainingProgram',
        entityId: program.id,
        ipAddress,
        metadata: { title: program.title, status: program.status },
      },
    });
    return program;
  });
}

export async function updateTrainingProgram(
  id: string,
  input: z.infer<typeof updateTrainingProgramSchema>,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const existing = await prisma.trainingProgram.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'TRAINING_NOT_FOUND', 'Training program not found.');
  }

  return prisma.$transaction(async (tx) => {
    const program = await tx.trainingProgram.update({
      where: { id },
      data: input,
      include: { resources: true },
    });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'TRAINING_UPDATED',
        entityType: 'TrainingProgram',
        entityId: program.id,
        ipAddress,
        metadata: { title: program.title },
      },
    });
    return program;
  });
}

export async function setTrainingStatus(
  id: string,
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED',
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const existing = await prisma.trainingProgram.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'TRAINING_NOT_FOUND', 'Training program not found.');
  }

  const actionMap = {
    PUBLISHED: 'TRAINING_PUBLISHED',
    DRAFT: 'TRAINING_UNPUBLISHED',
    ARCHIVED: 'TRAINING_ARCHIVED',
  } as const;

  return prisma.$transaction(async (tx) => {
    const program = await tx.trainingProgram.update({
      where: { id },
      data: { status },
      include: { resources: true },
    });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: actionMap[status],
        entityType: 'TrainingProgram',
        entityId: program.id,
        ipAddress,
      },
    });
    return program;
  });
}

export async function deleteTrainingProgram(
  id: string,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const existing = await prisma.trainingProgram.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'TRAINING_NOT_FOUND', 'Training program not found.');
  }

  await prisma.$transaction(async (tx) => {
    await tx.trainingResource.deleteMany({ where: { programId: id } });
    await tx.trainingProgram.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'TRAINING_DELETED',
        entityType: 'TrainingProgram',
        entityId: id,
        ipAddress,
        metadata: { title: existing.title },
      },
    });
  });
}

export async function addTrainingResource(
  programId: string,
  input: z.infer<typeof createTrainingResourceSchema>,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const program = await prisma.trainingProgram.findUnique({ where: { id: programId } });
  if (!program) {
    throw new AppError(404, 'TRAINING_NOT_FOUND', 'Training program not found.');
  }

  return prisma.$transaction(async (tx) => {
    const resource = await tx.trainingResource.create({
      data: { programId, ...input },
    });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'TRAINING_RESOURCE_ADDED',
        entityType: 'TrainingResource',
        entityId: resource.id,
        ipAddress,
        metadata: { programId, title: resource.title },
      },
    });
    return resource;
  });
}

export async function deleteTrainingResource(
  programId: string,
  resourceId: string,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const resource = await prisma.trainingResource.findFirst({
    where: { id: resourceId, programId },
  });
  if (!resource) {
    throw new AppError(404, 'RESOURCE_NOT_FOUND', 'Training resource not found.');
  }

  await prisma.$transaction(async (tx) => {
    await tx.trainingResource.delete({ where: { id: resourceId } });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'TRAINING_RESOURCE_DELETED',
        entityType: 'TrainingResource',
        entityId: resourceId,
        ipAddress,
        metadata: { programId },
      },
    });
  });
}

// =============================================================================
// 4. Higher Education Information (LOR & NOR Coming Soon from PortalSetting)
// =============================================================================
export async function getHigherEdPlaceholders(): Promise<{
  lorStatus: string;
  norStatus: string;
}> {
  const setting = await prisma.portalSetting.findUnique({
    where: { key: HIGHER_ED_PLACEHOLDERS_KEY },
  });
  const val = setting?.value as { lorStatus?: string; norStatus?: string } | null;
  return {
    lorStatus: typeof val?.lorStatus === 'string' && val.lorStatus ? val.lorStatus : 'COMING_SOON',
    norStatus: typeof val?.norStatus === 'string' && val.norStatus ? val.norStatus : 'COMING_SOON',
  };
}

export async function listPublicHigherEd() {
  const cached = await readCache<{
    items: unknown[];
    placeholders: { lorStatus: string; norStatus: string };
  }>(HIGHER_ED_CACHE_KEY);
  if (cached) return cached;

  const [items, placeholders] = await Promise.all([
    prisma.higherEdResource.findMany({
      where: { isPublished: true },
      orderBy: [{ updatedAt: 'desc' }],
      select: {
        id: true,
        title: true,
        content: true,
        externalUrl: true,
        updatedAt: true,
      },
    }),
    getHigherEdPlaceholders(),
  ]);

  const result = { items, placeholders };
  await writeCache(HIGHER_ED_CACHE_KEY, result);
  return result;
}

export async function listManagedHigherEd() {
  const [items, placeholders] = await Promise.all([
    prisma.higherEdResource.findMany({
      orderBy: [{ createdAt: 'desc' }],
    }),
    getHigherEdPlaceholders(),
  ]);
  return { items, placeholders };
}

export async function createHigherEdResource(
  input: z.infer<typeof createHigherEdResourceSchema>,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const created = await prisma.$transaction(async (tx) => {
    const item = await tx.higherEdResource.create({ data: input });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'HIGHER_ED_CREATED',
        entityType: 'HigherEdResource',
        entityId: item.id,
        ipAddress,
        metadata: { title: item.title, isPublished: item.isPublished },
      },
    });
    return item;
  });

  await invalidateCacheKey(HIGHER_ED_CACHE_KEY);
  return created;
}

export async function updateHigherEdResource(
  id: string,
  input: z.infer<typeof updateHigherEdResourceSchema>,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const existing = await prisma.higherEdResource.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'HIGHER_ED_NOT_FOUND', 'Higher education resource not found.');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const item = await tx.higherEdResource.update({ where: { id }, data: input });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'HIGHER_ED_UPDATED',
        entityType: 'HigherEdResource',
        entityId: item.id,
        ipAddress,
        metadata: { title: item.title, isPublished: item.isPublished },
      },
    });
    return item;
  });

  await invalidateCacheKey(HIGHER_ED_CACHE_KEY);
  return updated;
}

export async function deleteHigherEdResource(
  id: string,
  actorId: string,
  actorRole: UserRole,
  ipAddress?: string
) {
  const existing = await prisma.higherEdResource.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'HIGHER_ED_NOT_FOUND', 'Higher education resource not found.');
  }

  await prisma.$transaction(async (tx) => {
    await tx.higherEdResource.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: 'HIGHER_ED_DELETED',
        entityType: 'HigherEdResource',
        entityId: id,
        ipAddress,
        metadata: { title: existing.title },
      },
    });
  });

  await invalidateCacheKey(HIGHER_ED_CACHE_KEY);
}
