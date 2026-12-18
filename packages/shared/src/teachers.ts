import { z } from 'zod';
import {
  frozenAcademyPercentageSchema,
  type FrozenAcademyPercentage,
} from './finance.js';
import { STUDENT_LEVELS, studentLevelSchema } from './students.js';

/** Teaching level uses the same CEFR scale as student placement. */
export const TEACHER_LEVELS = STUDENT_LEVELS;
export const teacherLevelSchema = studentLevelSchema;
export type TeacherLevel = z.infer<typeof teacherLevelSchema>;

/**
 * Ordered CEFR list for display (AMP-02). Input may be unsorted; output is
 * unique and sorted A1→C2.
 */
export function sortTeacherLevels(
  levels: readonly TeacherLevel[],
): TeacherLevel[] {
  const order = new Map(
    TEACHER_LEVELS.map((level, index) => [level, index] as const),
  );
  return [...new Set(levels)].sort(
    (a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0),
  );
}

/**
 * One or more CEFR levels a teacher can teach (AMP-02).
 * Sorting/dedupe happens in domain stores via `sortTeacherLevels` (keeps the
 * Zod contract OpenAPI-representable — no `.transform`).
 */
export const teacherLevelsSchema = z
  .array(teacherLevelSchema)
  .min(1)
  .max(TEACHER_LEVELS.length);

/** Basic availability for assignment; distinct from account isActive. */
export const TEACHER_AVAILABILITIES = [
  'AVAILABLE',
  'UNAVAILABLE',
  'LIMITED',
] as const;

export const teacherAvailabilitySchema = z.enum(TEACHER_AVAILABILITIES);
export type TeacherAvailability = z.infer<typeof teacherAvailabilitySchema>;

const namePartSchema = z.string().trim().min(1).max(80);

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254));

/**
 * Public teacher record. Never includes password hashes or other User secrets.
 * effective* are derived server-side from override ?? academy global (#55).
 * `levels` replaces singular `level` (AMP-02).
 */
export const teacherSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  email: z.string().email(),
  firstName: namePartSchema,
  lastName: namePartSchema,
  levels: teacherLevelsSchema,
  availability: teacherAvailabilitySchema,
  isActive: z.boolean(),
  /** Signed or public URL when an avatar is stored; null = use initials. */
  avatarUrl: z.string().url().nullable(),
  /** null = use academy-wide finance settings. */
  academyPercentageOverride: frozenAcademyPercentageSchema.nullable(),
  effectiveAcademyPercentage: frozenAcademyPercentageSchema,
  effectiveTeacherPercentage: z.number().int().positive(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Teacher = z.infer<typeof teacherSchema>;

export const teacherListResponseSchema = z.object({
  teachers: z.array(teacherSchema),
});

export type TeacherListResponse = z.infer<typeof teacherListResponseSchema>;

export const teacherResponseSchema = z.object({
  teacher: teacherSchema,
});

export type TeacherResponse = z.infer<typeof teacherResponseSchema>;

/**
 * Create a registry teacher.
 * - Existing TEACHER user without profile: password optional.
 * - New identity: omit password to send an activation invite (S10-AUTH-02);
 *   if password is provided, the account is created ready to log in.
 */
export const createTeacherRequestSchema = z.object({
  email: emailSchema,
  password: z.string().min(12).max(256).optional(),
  firstName: namePartSchema,
  lastName: namePartSchema,
  levels: teacherLevelsSchema,
  availability: teacherAvailabilitySchema.optional(),
  isActive: z.boolean().optional(),
  academyPercentageOverride: frozenAcademyPercentageSchema.nullable().optional(),
});

export type CreateTeacherRequest = z.infer<typeof createTeacherRequestSchema>;

export const updateTeacherRequestSchema = z
  .object({
    firstName: namePartSchema.optional(),
    lastName: namePartSchema.optional(),
    levels: teacherLevelsSchema.optional(),
    availability: teacherAvailabilitySchema.optional(),
    isActive: z.boolean().optional(),
    /** Explicit null clears override (back to academy global). */
    academyPercentageOverride: frozenAcademyPercentageSchema.nullable().optional(),
  })
  .refine(
    (value) =>
      value.firstName !== undefined ||
      value.lastName !== undefined ||
      value.levels !== undefined ||
      value.availability !== undefined ||
      value.isActive !== undefined ||
      value.academyPercentageOverride !== undefined,
    { message: 'At least one field is required.' },
  );

export type UpdateTeacherRequest = z.infer<typeof updateTeacherRequestSchema>;

export type TeacherAcademyPercentageOverride = FrozenAcademyPercentage | null;

/** MEJ-01: teacher may teach the student's placement level. */
export function teacherLevelsIncludeStudent(
  teacherLevels: readonly TeacherLevel[],
  studentLevel: TeacherLevel,
): boolean {
  return teacherLevels.includes(studentLevel);
}
