import { z } from 'zod';
import { courseServiceTypeSchema } from './service-types.js';
import { financeCurrencySchema } from './finance.js';
import { teacherAvailabilitySchema, teacherLevelsSchema } from './teachers.js';

export const TEACHER_AVATAR_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;
export type TeacherAvatarMimeType =
  (typeof TEACHER_AVATAR_ALLOWED_MIME_TYPES)[number];
export const teacherAvatarMimeTypeSchema = z.enum(
  TEACHER_AVATAR_ALLOWED_MIME_TYPES,
);
export function isTeacherAvatarAllowedMimeType(
  value: string,
): value is TeacherAvatarMimeType {
  return (TEACHER_AVATAR_ALLOWED_MIME_TYPES as readonly string[]).includes(
    value,
  );
}

export const TEACHER_AVATAR_MAX_BYTES = 2 * 1024 * 1024;

export const createTeacherAvatarUploadRequestSchema = z.object({
  mimeType: teacherAvatarMimeTypeSchema,
  sizeBytes: z.number().int().positive().max(TEACHER_AVATAR_MAX_BYTES),
  originalFilename: z.string().trim().min(1).max(255),
});
export type CreateTeacherAvatarUploadRequest = z.infer<
  typeof createTeacherAvatarUploadRequestSchema
>;

export const teacherAvatarUploadResponseSchema = z.object({
  uploadUrl: z.string().url(),
  expiresInSeconds: z.number().int().positive(),
  avatarStorageKey: z.string().min(1),
});
export type TeacherAvatarUploadResponse = z.infer<
  typeof teacherAvatarUploadResponseSchema
>;

export const privateClassBookingStatusSchema = z.enum([
  'PENDING_PAYMENT',
  'CONFIRMED',
  'CANCELLED',
]);
export type PrivateClassBookingStatus = z.infer<
  typeof privateClassBookingStatusSchema
>;

export const teacherPrivateOfferSchema = z.object({
  id: z.string().uuid(),
  teacherId: z.string().uuid(),
  courseId: z.string().uuid(),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(500).nullable(),
  isActive: z.boolean(),
  serviceType: courseServiceTypeSchema,
  durationMinutes: z.number().int().positive(),
  amountMinor: z.number().int().nonnegative(),
  currency: financeCurrencySchema,
  teacherFirstName: z.string().trim().min(1).max(80),
  teacherLastName: z.string().trim().min(1).max(80),
  teacherLevels: teacherLevelsSchema,
  teacherAvailability: teacherAvailabilitySchema,
  avatarUrl: z.string().url().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type TeacherPrivateOffer = z.infer<typeof teacherPrivateOfferSchema>;

export const teacherPrivateOfferListResponseSchema = z.object({
  offers: z.array(teacherPrivateOfferSchema),
});
export type TeacherPrivateOfferListResponse = z.infer<
  typeof teacherPrivateOfferListResponseSchema
>;

export const teacherPrivateOfferResponseSchema = z.object({
  offer: teacherPrivateOfferSchema,
});
export type TeacherPrivateOfferResponse = z.infer<
  typeof teacherPrivateOfferResponseSchema
>;

export const createTeacherPrivateOfferRequestSchema = z.object({
  teacherId: z.string().uuid(),
  courseId: z.string().uuid(),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(500).optional().nullable(),
  isActive: z.boolean().optional(),
});
export type CreateTeacherPrivateOfferRequest = z.infer<
  typeof createTeacherPrivateOfferRequestSchema
>;

export const updateTeacherPrivateOfferRequestSchema = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    description: z.string().trim().max(500).nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (value) =>
      value.title !== undefined ||
      value.description !== undefined ||
      value.isActive !== undefined,
    { message: 'At least one field is required.' },
  );
export type UpdateTeacherPrivateOfferRequest = z.infer<
  typeof updateTeacherPrivateOfferRequestSchema
>;

export const teacherAvailabilityWindowSchema = z.object({
  id: z.string().uuid(),
  teacherId: z.string().uuid(),
  dayOfWeek: z.number().int().min(0).max(6),
  startMinute: z.number().int().min(0).max(1439),
  endMinute: z.number().int().min(1).max(1440),
  timezone: z.string().trim().min(1).max(64),
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type TeacherAvailabilityWindow = z.infer<
  typeof teacherAvailabilityWindowSchema
>;

export const teacherAvailabilityWindowListResponseSchema = z.object({
  windows: z.array(teacherAvailabilityWindowSchema),
});
export type TeacherAvailabilityWindowListResponse = z.infer<
  typeof teacherAvailabilityWindowListResponseSchema
>;

export const createTeacherAvailabilityWindowRequestSchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    startMinute: z.number().int().min(0).max(1439),
    endMinute: z.number().int().min(1).max(1440),
    timezone: z.string().trim().min(1).max(64).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => value.endMinute > value.startMinute, {
    message: 'endMinute must be greater than startMinute.',
  });
export type CreateTeacherAvailabilityWindowRequest = z.infer<
  typeof createTeacherAvailabilityWindowRequestSchema
>;

export const privateClassSlotSchema = z.object({
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
});
export type PrivateClassSlot = z.infer<typeof privateClassSlotSchema>;

export const privateClassSlotListResponseSchema = z.object({
  slots: z.array(privateClassSlotSchema),
});
export type PrivateClassSlotListResponse = z.infer<
  typeof privateClassSlotListResponseSchema
>;

export const privateClassBookingSchema = z.object({
  id: z.string().uuid(),
  studentId: z.string().uuid(),
  offerId: z.string().uuid(),
  teacherId: z.string().uuid(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  status: privateClassBookingStatusSchema,
  groupId: z.string().uuid().nullable(),
  classSessionId: z.string().uuid().nullable(),
  chargeId: z.string().uuid().nullable(),
  checkoutUrl: z.string().url().nullable().optional(),
  offerTitle: z.string().optional(),
  amountMinor: z.number().int().nonnegative().optional(),
  currency: financeCurrencySchema.optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type PrivateClassBooking = z.infer<typeof privateClassBookingSchema>;

export const privateClassBookingResponseSchema = z.object({
  booking: privateClassBookingSchema,
});
export type PrivateClassBookingResponse = z.infer<
  typeof privateClassBookingResponseSchema
>;

export const createPrivateClassBookingRequestSchema = z.object({
  offerId: z.string().uuid(),
  startsAt: z.string().datetime(),
});
export type CreatePrivateClassBookingRequest = z.infer<
  typeof createPrivateClassBookingRequestSchema
>;
