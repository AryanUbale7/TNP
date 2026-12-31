import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import type { UpdateStudentProfileInput } from './students.schemas.js';
import { normalizeStudentPhoto, studentPhotoDataUrl } from './student-photo.js';

export async function getStudentProfileByUserId(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      emailVerifiedAt: true,
      lastLoginAt: true,
      createdAt: true,
      studentProfile: {
        select: {
          id: true,
          fullName: true,
          rollNumber: true,
          departmentId: true,
          admissionYear: true,
          graduationYear: true,
          phone: true,
          photo: { select: { jpeg: true } },
          createdAt: true,
          updatedAt: true,
          department: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
      },
    },
  });

  if (!user || user.role !== 'STUDENT' || !user.studentProfile) {
    throw new AppError(404, 'PROFILE_NOT_FOUND', 'Student profile not found.');
  }

  const departments = await prisma.department.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, code: true },
  });

  const { photo, ...profile } = user.studentProfile;
  return {
    account: {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
      emailVerifiedAt: user.emailVerifiedAt,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
    },
    profile: { ...profile, photoDataUrl: studentPhotoDataUrl(photo) },
    departments,
  };
}

export async function updateStudentProfileByUserId(
  userId: string,
  input: UpdateStudentProfileInput,
  ipAddress?: string
) {
  const existing = await prisma.studentProfile.findUnique({
    where: { userId },
    include: { user: { select: { role: true, status: true } } },
  });

  if (!existing || existing.user.role !== 'STUDENT') {
    throw new AppError(404, 'PROFILE_NOT_FOUND', 'Student profile not found.');
  }

  if (input.departmentId) {
    const dept = await prisma.department.findUnique({
      where: { id: input.departmentId },
      select: { id: true, isActive: true },
    });
    if (!dept || !dept.isActive) {
      throw new AppError(400, 'INVALID_DEPARTMENT', 'Selected department is not valid.');
    }
  }

  const nextAdmission =
    input.admissionYear !== undefined ? input.admissionYear : existing.admissionYear;
  const nextGraduation =
    input.graduationYear !== undefined ? input.graduationYear : existing.graduationYear;

  if (nextAdmission && nextGraduation && nextGraduation < nextAdmission) {
    throw new AppError(
      400,
      'INVALID_YEAR_RANGE',
      'Graduation year must be greater than or equal to admission year.'
    );
  }

  const jpeg = input.photoDataUrl ? normalizeStudentPhoto(input.photoDataUrl) : undefined;
  const updated = await prisma.$transaction(async (tx) => {
    const profile = await tx.studentProfile.update({
      where: { userId },
      data: {
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(input.departmentId !== undefined ? { departmentId: input.departmentId } : {}),
        ...(input.admissionYear !== undefined ? { admissionYear: input.admissionYear } : {}),
        ...(input.graduationYear !== undefined ? { graduationYear: input.graduationYear } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(jpeg ? { photo: { upsert: { create: { jpeg }, update: { jpeg } } } } : {}),
      },
      select: {
        id: true,
        fullName: true,
        rollNumber: true,
        departmentId: true,
        admissionYear: true,
        graduationYear: true,
        phone: true,
        createdAt: true,
        updatedAt: true,
        department: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
    });

    if (input.photoDataUrl === null) {
      await tx.studentProfilePhoto.deleteMany({ where: { profileId: profile.id } });
    }
    const photo = await tx.studentProfilePhoto.findUnique({
      where: { profileId: profile.id },
      select: { jpeg: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: userId,
        actorRole: 'STUDENT',
        action: 'STUDENT_PROFILE_UPDATED',
        entityType: 'StudentProfile',
        entityId: profile.id,
        ipAddress,
        metadata: {
          updatedFields: Object.keys(input),
        },
      },
    });

    return { ...profile, photoDataUrl: studentPhotoDataUrl(photo) };
  });

  return updated;
}
