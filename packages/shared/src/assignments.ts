import { z } from 'zod';
import { teacherAvailabilitySchema, teacherLevelsSchema } from './teachers.js';

/**
 * Current Student → Teacher assignment (no history in this stage).
 */
export const teacherAssignmentSchema = z.object({
  studentId: z.string().uuid(),
  teacherId: z.string().uuid(),
  assignedAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type TeacherAssignment = z.infer<typeof teacherAssignmentSchema>;

export const teacherAssignmentResponseSchema = z.object({
  assignment: teacherAssignmentSchema,
});

export type TeacherAssignmentResponse = z.infer<
  typeof teacherAssignmentResponseSchema
>;

export const assignTeacherRequestSchema = z.object({
  teacherId: z.string().uuid(),
});

export type AssignTeacherRequest = z.infer<typeof assignTeacherRequestSchema>;

/**
 * Sanitized teacher card for the private student picker (AMP-05).
 * No email, finance %, or userId.
 */
export const studentTeacherCatalogEntrySchema = z.object({
  id: z.string().uuid(),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  levels: teacherLevelsSchema,
  availability: teacherAvailabilitySchema,
  avatarUrl: z.string().url().nullable(),
});

export type StudentTeacherCatalogEntry = z.infer<
  typeof studentTeacherCatalogEntrySchema
>;

export const studentTeacherCatalogResponseSchema = z.object({
  teachers: z.array(studentTeacherCatalogEntrySchema),
  selectedTeacherId: z.string().uuid().nullable(),
});

export type StudentTeacherCatalogResponse = z.infer<
  typeof studentTeacherCatalogResponseSchema
>;

/** Own assignment for `/students/me/teacher` (null when unassigned). */
export const studentOwnTeacherResponseSchema = z.object({
  assignment: teacherAssignmentSchema.nullable(),
  teacher: studentTeacherCatalogEntrySchema.nullable(),
});

export type StudentOwnTeacherResponse = z.infer<
  typeof studentOwnTeacherResponseSchema
>;
