import { z } from 'zod';
import { photoDataUrlSchema } from './student-photo.js';

const currentYear = new Date().getFullYear();

export const studentAcademicDetails = z.object({
    admissionYear: z.coerce
      .number()
      .int()
      .min(2000)
      .max(currentYear + 1)
      .nullable()
      .optional(),
    graduationYear: z.coerce
      .number()
      .int()
      .min(2000)
      .max(currentYear + 8)
      .nullable()
      .optional(),
    phone: z
      .union([
        z
          .string()
          .trim()
          .regex(/^[+\d\s()-]{7,20}$/, 'Phone number must be 7-20 valid characters'),
        z.literal(''),
      ])
      .nullable()
      .optional()
      .transform((v) => (v === '' ? null : v)),
});

export function validStudentYears(data: { admissionYear?: number | null; graduationYear?: number | null }) {
  return data.admissionYear == null || data.graduationYear == null || data.graduationYear >= data.admissionYear;
}

export const studentYearError = {
  message: 'Graduation year must be greater than or equal to admission year',
  path: ['graduationYear'],
};

export const updateStudentProfileSchema = studentAcademicDetails.extend({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120).optional(),
    departmentId: z.string().uuid('Invalid department ID').nullable().optional(),
    photoDataUrl: photoDataUrlSchema.nullable().optional(),
  })
  .strict()
  .refine(validStudentYears, studentYearError);

export type UpdateStudentProfileInput = z.infer<typeof updateStudentProfileSchema>;
