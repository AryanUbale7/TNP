import { z } from 'zod';

const httpUrlSchema = z
  .string()
  .trim()
  .url('Must be a valid URL')
  .refine((val) => val.startsWith('http://') || val.startsWith('https://'), {
    message: 'URL must use http:// or https://',
  });

const optionalHttpUrlSchema = z
  .union([httpUrlSchema, z.literal('')])
  .nullable()
  .optional()
  .transform((v) => (v === '' ? null : v));

const optionalTrimmedString = (max: number) =>
  z
    .union([z.string().trim().max(max), z.literal('')])
    .nullable()
    .optional()
    .transform((v) => (v === '' ? null : v));

const optionalEmailSchema = z
  .union([z.string().trim().email('Must be a valid email'), z.literal('')])
  .nullable()
  .optional()
  .transform((v) => (v === '' ? null : v?.toLowerCase()));

const optionalIsoDateSchema = z
  .union([z.string().datetime({ offset: true }), z.string().datetime({ local: true }), z.literal('')])
  .nullable()
  .optional()
  .transform((v) => (!v ? null : new Date(v)));

// 1. T&P Department Structure
export const createDepartmentMemberSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    designation: z.string().trim().min(2).max(120),
    departmentLabel: optionalTrimmedString(120),
    email: optionalEmailSchema,
    phone: optionalTrimmedString(25),
    tierOrder: z.coerce.number().int().min(0).max(100).default(0),
    sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
    isActive: z.boolean().default(true),
  })
  .strict();

export const updateDepartmentMemberSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    designation: z.string().trim().min(2).max(120).optional(),
    departmentLabel: optionalTrimmedString(120),
    email: optionalEmailSchema,
    phone: optionalTrimmedString(25),
    tierOrder: z.coerce.number().int().min(0).max(100).optional(),
    sortOrder: z.coerce.number().int().min(0).max(1000).optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

// 2. Rules & Regulations
export const createRuleDocumentSchema = z
  .object({
    title: z.string().trim().min(3).max(180),
    category: z.string().trim().min(2).max(80),
    content: z.string().trim().min(5).max(10000),
    effectiveDate: optionalIsoDateSchema,
    isPublished: z.boolean().default(false),
    sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
  })
  .strict();

export const updateRuleDocumentSchema = z
  .object({
    title: z.string().trim().min(3).max(180).optional(),
    category: z.string().trim().min(2).max(80).optional(),
    content: z.string().trim().min(5).max(10000).optional(),
    effectiveDate: optionalIsoDateSchema,
    isPublished: z.boolean().optional(),
    sortOrder: z.coerce.number().int().min(0).max(1000).optional(),
  })
  .strict();

// 3. Training & Skill Development
export const createTrainingProgramSchema = z
  .object({
    title: z.string().trim().min(3).max(180),
    category: z.enum(['TECHNICAL', 'NON_TECHNICAL', 'WORKSHOP', 'SEMINAR']),
    description: optionalTrimmedString(5000),
    speaker: optionalTrimmedString(160),
    venueOrLink: optionalTrimmedString(300),
    eventDate: optionalIsoDateSchema,
    status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
  })
  .strict();

export const updateTrainingProgramSchema = z
  .object({
    title: z.string().trim().min(3).max(180).optional(),
    category: z.enum(['TECHNICAL', 'NON_TECHNICAL', 'WORKSHOP', 'SEMINAR']).optional(),
    description: optionalTrimmedString(5000),
    speaker: optionalTrimmedString(160),
    venueOrLink: optionalTrimmedString(300),
    eventDate: optionalIsoDateSchema,
  })
  .strict();

export const createTrainingResourceSchema = z
  .object({
    title: z.string().trim().min(2).max(180),
    urlOrKey: httpUrlSchema,
    resourceType: z.enum(['LINK', 'PDF', 'SLIDE', 'VIDEO_LINK']).default('LINK'),
  })
  .strict();

// 4. Higher Education Information (LOR/NOR remain Coming Soon in PortalSetting)
export const createHigherEdResourceSchema = z
  .object({
    title: z.string().trim().min(3).max(180),
    content: optionalTrimmedString(8000),
    externalUrl: optionalHttpUrlSchema,
    isPublished: z.boolean().default(false),
  })
  .strict();

export const updateHigherEdResourceSchema = z
  .object({
    title: z.string().trim().min(3).max(180).optional(),
    content: optionalTrimmedString(8000),
    externalUrl: optionalHttpUrlSchema,
    isPublished: z.boolean().optional(),
  })
  .strict();
