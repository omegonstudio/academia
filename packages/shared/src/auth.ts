import { z } from 'zod';
import { roleSchema } from './roles.js';
import { ianaTimeZoneSchema } from './timezones.js';

/**
 * Login credentials as accepted at the API boundary.
 *
 * The maximum password length is bounded so an oversized body can never reach
 * the key-derivation function.
 */
export const loginRequestSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(1).max(256),
});

export type LoginRequest = z.infer<typeof loginRequestSchema>;

/**
 * Commercial/academic access scope (S11-MEM-04, DECISIONS #66). Independent of
 * `User.isActive`: MEMBERSHIP_ONLY students can log in but only reach the
 * membership + checkout shell. Non-students are always FULL.
 */
export const ACCESS_SCOPES = ['FULL', 'MEMBERSHIP_ONLY'] as const;
export const accessScopeSchema = z.enum(ACCESS_SCOPES);
export type AccessScope = z.infer<typeof accessScopeSchema>;

/** Stable API error code returned when a MEMBERSHIP_ONLY session hits an academic route. */
export const ACADEMIC_ACCESS_PAUSED_CODE = 'ACADEMIC_ACCESS_PAUSED';

/**
 * The authenticated identity exposed to clients. This shape is deliberately
 * minimal: it must never carry a password hash, a token or internal metadata.
 */
export const sessionUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string().nullable(),
  role: roleSchema,
  /** Persisted IANA preference; null → fall back to academy timezone. */
  timezone: ianaTimeZoneSchema.nullable(),
  /** Server-derived; never trusted from the client (#66). */
  accessScope: accessScopeSchema,
});

export type SessionUser = z.infer<typeof sessionUserSchema>;

export const sessionResponseSchema = z.object({
  user: sessionUserSchema,
  /** Present on login /auth/me; omitted on provision responses. */
  academyTimezone: ianaTimeZoneSchema.optional(),
});

export type SessionResponse = z.infer<typeof sessionResponseSchema>;

/** Authenticated self-service timezone update (S10-TZ-01). */
export const updateTimezoneRequestSchema = z.object({
  /** IANA id, or null to clear and use the academy fallback. */
  timezone: ianaTimeZoneSchema.nullable(),
});

export type UpdateTimezoneRequest = z.infer<typeof updateTimezoneRequestSchema>;

/** Shared payload shape for role provisioning (DIRECTOR, ADMINISTRATIVE, TEACHER, …). */
export const provisionUserRequestSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(12).max(256),
  name: z.string().trim().min(1).max(120).optional(),
});

export type ProvisionUserRequest = z.infer<typeof provisionUserRequestSchema>;

export const provisionDirectorRequestSchema = provisionUserRequestSchema;
export type ProvisionDirectorRequest = ProvisionUserRequest;

export const provisionAdministrativeRequestSchema = provisionUserRequestSchema;
export type ProvisionAdministrativeRequest = ProvisionUserRequest;

export const provisionTeacherRequestSchema = provisionUserRequestSchema;
export type ProvisionTeacherRequest = ProvisionUserRequest;

export const provisionStudentRequestSchema = provisionUserRequestSchema;
export type ProvisionStudentRequest = ProvisionUserRequest;

/** Password recovery request (S10-AUTH-01). Always returns the same client shape. */
export const passwordForgotRequestSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
});

export type PasswordForgotRequest = z.infer<typeof passwordForgotRequestSchema>;

export const passwordForgotResponseSchema = z.object({
  ok: z.literal(true),
});

export type PasswordForgotResponse = z.infer<
  typeof passwordForgotResponseSchema
>;

/** Complete reset with the email token (single-use). */
export const passwordResetRequestSchema = z.object({
  token: z.string().trim().min(20).max(512),
  password: z.string().min(12).max(256),
});

export type PasswordResetRequest = z.infer<typeof passwordResetRequestSchema>;

export const passwordResetResponseSchema = z.object({
  ok: z.literal(true),
});

export type PasswordResetResponse = z.infer<typeof passwordResetResponseSchema>;

/** Accept account activation invite (S10-AUTH-02). */
export const accountInvitationAcceptRequestSchema = z.object({
  token: z.string().trim().min(20).max(512),
  password: z.string().min(12).max(256),
});

export type AccountInvitationAcceptRequest = z.infer<
  typeof accountInvitationAcceptRequestSchema
>;

export const accountInvitationAcceptResponseSchema = z.object({
  ok: z.literal(true),
});

export type AccountInvitationAcceptResponse = z.infer<
  typeof accountInvitationAcceptResponseSchema
>;

/** Resend activation invite for a pending user (admin). */
export const accountInvitationResendRequestSchema = z.object({
  userId: z.string().uuid(),
});

export type AccountInvitationResendRequest = z.infer<
  typeof accountInvitationResendRequestSchema
>;

export const accountInvitationResendResponseSchema = z.object({
  ok: z.literal(true),
});

export type AccountInvitationResendResponse = z.infer<
  typeof accountInvitationResendResponseSchema
>;

/** Authenticated password change (S10-AUTH-03). */
export const passwordChangeRequestSchema = z.object({
  currentPassword: z.string().min(1).max(256),
  newPassword: z.string().min(12).max(256),
});

export type PasswordChangeRequest = z.infer<typeof passwordChangeRequestSchema>;

export const passwordChangeResponseSchema = z.object({
  ok: z.literal(true),
});

export type PasswordChangeResponse = z.infer<
  typeof passwordChangeResponseSchema
>;
