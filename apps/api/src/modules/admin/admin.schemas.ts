import { TPO_PERMISSION_KEYS } from '@tnp/shared';
import { z } from 'zod';

const permissionsShape = Object.fromEntries(
  TPO_PERMISSION_KEYS.map((key) => [key, z.boolean().optional()])
) as Record<(typeof TPO_PERMISSION_KEYS)[number], z.ZodOptional<z.ZodBoolean>>;

export const createTpoSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  permissions: z.object(permissionsShape).optional(),
});

export const updateTpoSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
  permissions: z.object(permissionsShape).optional(),
});

export const createAllowedDomainSchema = z.object({
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9.-]+\.[a-z]{2,}$/, 'Must be a valid domain name (e.g. college.edu.in)'),
  isActive: z.boolean().optional().default(true),
});

export const updateAllowedDomainSchema = z.object({
  isActive: z.boolean(),
});

export type CreateTpoInput = z.infer<typeof createTpoSchema>;
export type UpdateTpoInput = z.infer<typeof updateTpoSchema>;
export type CreateAllowedDomainInput = z.infer<typeof createAllowedDomainSchema>;
export type UpdateAllowedDomainInput = z.infer<typeof updateAllowedDomainSchema>;
