import { z } from 'zod';
import { studentLevelSchema } from './students.js';

export const STUDENT_APPLICATION_STATUSES = [
  'PENDING',
  'APPROVED',
  'REJECTED',
] as const;

export const studentApplicationStatusSchema = z.enum(
  STUDENT_APPLICATION_STATUSES,
);
export type StudentApplicationStatus = z.infer<
  typeof studentApplicationStatusSchema
>;

const namePartSchema = z.string().trim().min(1).max(80);

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254));

/** Public applicant record (no User until staff approves). */
export const studentApplicationSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  firstName: namePartSchema,
  lastName: namePartSchema,
  selfReportedLevel: studentLevelSchema.nullable(),
  goals: z.string().max(2000).nullable(),
  status: studentApplicationStatusSchema,
  assignedLevel: studentLevelSchema.nullable(),
  assignedTeacherId: z.string().uuid().nullable(),
  studentId: z.string().uuid().nullable(),
  reviewNotes: z.string().max(2000).nullable(),
  /** User id of reviewer (UUID in Prod; opaque string in some test fixtures). */
  reviewedByUserId: z.string().min(1).max(64).nullable(),
  reviewedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type StudentApplication = z.infer<typeof studentApplicationSchema>;

export const studentApplicationListResponseSchema = z.object({
  applications: z.array(studentApplicationSchema),
});

export type StudentApplicationListResponse = z.infer<
  typeof studentApplicationListResponseSchema
>;

export const studentApplicationResponseSchema = z.object({
  application: studentApplicationSchema,
});

export type StudentApplicationResponse = z.infer<
  typeof studentApplicationResponseSchema
>;

/** Public /registro form — does not create User/Student. */
export const createStudentApplicationRequestSchema = z.object({
  email: emailSchema,
  firstName: namePartSchema,
  lastName: namePartSchema,
  selfReportedLevel: studentLevelSchema.optional(),
  goals: z.string().trim().max(2000).optional(),
});

export type CreateStudentApplicationRequest = z.infer<
  typeof createStudentApplicationRequestSchema
>;

export const createStudentApplicationResponseSchema = z.object({
  ok: z.literal(true),
});

export type CreateStudentApplicationResponse = z.infer<
  typeof createStudentApplicationResponseSchema
>;

export const approveStudentApplicationRequestSchema = z.object({
  level: studentLevelSchema,
  teacherId: z.string().uuid().optional(),
  reviewNotes: z.string().trim().max(2000).optional(),
});

export type ApproveStudentApplicationRequest = z.infer<
  typeof approveStudentApplicationRequestSchema
>;

export const rejectStudentApplicationRequestSchema = z.object({
  reviewNotes: z.string().trim().max(2000).optional(),
});

export type RejectStudentApplicationRequest = z.infer<
  typeof rejectStudentApplicationRequestSchema
>;

export const studentApplicationListQuerySchema = z.object({
  status: studentApplicationStatusSchema.optional(),
});

export type StudentApplicationListQuery = z.infer<
  typeof studentApplicationListQuerySchema
>;
