import { z } from 'zod';

const optionalUrlSchema = z
  .union([z.string().trim().url('Must be a valid URL'), z.literal('')])
  .optional()
  .transform((v) => (v === '' ? null : v ?? null));

const optionalIsoDateSchema = z
  .union([z.string().datetime({ offset: true }), z.string().datetime({ local: true }), z.literal('')])
  .optional()
  .nullable()
  .transform((v) => {
    if (!v) return null;
    return new Date(v);
  });

export const createAnnouncementSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(180),
    body: z.string().trim().min(5, 'Body must be at least 5 characters').max(5000),
    externalUrl: optionalUrlSchema,
    priority: z.coerce.number().int().min(0).max(100).default(0),
    status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
    publishAt: optionalIsoDateSchema,
    expiresAt: optionalIsoDateSchema,
  })
  .refine(
    (data) => {
      if (data.publishAt && data.expiresAt) {
        return data.expiresAt > data.publishAt;
      }
      return true;
    },
    { message: 'Expiry date must be after publish date', path: ['expiresAt'] }
  );

export const updateAnnouncementSchema = z
  .object({
    title: z.string().trim().min(3).max(180).optional(),
    body: z.string().trim().min(5).max(5000).optional(),
    externalUrl: optionalUrlSchema,
    priority: z.coerce.number().int().min(0).max(100).optional(),
    publishAt: optionalIsoDateSchema,
    expiresAt: optionalIsoDateSchema,
  })
  .refine(
    (data) => {
      if (data.publishAt && data.expiresAt) {
        return data.expiresAt > data.publishAt;
      }
      return true;
    },
    { message: 'Expiry date must be after publish date', path: ['expiresAt'] }
  );

export const setVisibilitySchema = z.object({
  mode: z.enum(['PUBLIC', 'AUTHENTICATED_ONLY']),
});

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>;
