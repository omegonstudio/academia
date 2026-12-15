import { z } from 'zod';
import { accessScopeSchema } from './auth.js';
import {
  chargeStatusSchema,
  financeCurrencySchema,
  nonNegativeMoneyMinorStringSchema,
} from './finance.js';

/**
 * Nivel Plata membership catalog (S11-MEM-02, DECISIONS #65).
 *
 * Money follows the Finance convention: integer minor units serialized as
 * decimal strings (`moneyMinorToString`). The frontend never owns prices.
 */

export const MEMBERSHIP_BILLING_PERIODS = ['MONTH', 'QUARTER', 'YEAR'] as const;
export type MembershipBillingPeriod =
  (typeof MEMBERSHIP_BILLING_PERIODS)[number];
export const membershipBillingPeriodSchema = z.enum(MEMBERSHIP_BILLING_PERIODS);

export const MEMBERSHIP_PLAN_CODE_PATTERN = /^[a-z][a-z0-9_-]{1,31}$/;
export const MEMBERSHIP_PLAN_NAME_MAX_LENGTH = 80;
export const MEMBERSHIP_HIGHLIGHT_MAX_LENGTH = 160;
export const MEMBERSHIP_HIGHLIGHTS_MAX_ITEMS = 10;
/** Upper bound on minor units (digits) to keep BigInt/JSON sane. */
export const MEMBERSHIP_AMOUNT_MAX_DIGITS = 12;

const positiveAmountMinorStringSchema = nonNegativeMoneyMinorStringSchema
  .max(MEMBERSHIP_AMOUNT_MAX_DIGITS)
  .refine((value) => BigInt(value) > 0n, {
    message: 'Amount must be greater than zero.',
  });

const membershipHighlightsSchema = z
  .array(z.string().trim().min(1).max(MEMBERSHIP_HIGHLIGHT_MAX_LENGTH))
  .max(MEMBERSHIP_HIGHLIGHTS_MAX_ITEMS);

const membershipPlanNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(MEMBERSHIP_PLAN_NAME_MAX_LENGTH);

const savingsPercentSchema = z.number().int().min(0).max(100);

export const membershipPlanSchema = z.object({
  id: z.string().uuid(),
  code: z.string().regex(MEMBERSHIP_PLAN_CODE_PATTERN),
  name: z.string(),
  billingPeriod: membershipBillingPeriodSchema,
  amountMinor: nonNegativeMoneyMinorStringSchema,
  currency: financeCurrencySchema,
  monthlyEquivalentMinor: nonNegativeMoneyMinorStringSchema.nullable(),
  savingsPercent: z.number().int().nullable(),
  highlights: z.array(z.string()),
  isRecommended: z.boolean(),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type MembershipPlan = z.infer<typeof membershipPlanSchema>;

export const membershipPlanListResponseSchema = z.object({
  plans: z.array(membershipPlanSchema),
});

export type MembershipPlanListResponse = z.infer<
  typeof membershipPlanListResponseSchema
>;

export const membershipPlanResponseSchema = z.object({
  plan: membershipPlanSchema,
});

export type MembershipPlanResponse = z.infer<
  typeof membershipPlanResponseSchema
>;

/** Student-facing catalog: active plans (sorted) + shared benefits copy. */
export const membershipCatalogResponseSchema = z.object({
  plans: z.array(membershipPlanSchema),
  benefits: z.array(z.string()),
});

export type MembershipCatalogResponse = z.infer<
  typeof membershipCatalogResponseSchema
>;

export const createMembershipPlanRequestSchema = z.object({
  code: z.string().trim().regex(MEMBERSHIP_PLAN_CODE_PATTERN),
  name: membershipPlanNameSchema,
  billingPeriod: membershipBillingPeriodSchema,
  amountMinor: positiveAmountMinorStringSchema,
  currency: financeCurrencySchema.optional(),
  monthlyEquivalentMinor: positiveAmountMinorStringSchema.nullable().optional(),
  savingsPercent: savingsPercentSchema.nullable().optional(),
  highlights: membershipHighlightsSchema.optional(),
  isRecommended: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export type CreateMembershipPlanRequest = z.infer<
  typeof createMembershipPlanRequestSchema
>;

/**
 * `code` and `billingPeriod` are immutable after creation (checkout and
 * frozen subscriptions reference them). Active state uses dedicated routes
 * and ordering uses `reorder`.
 */
export const updateMembershipPlanRequestSchema = z
  .object({
    name: membershipPlanNameSchema.optional(),
    amountMinor: positiveAmountMinorStringSchema.optional(),
    currency: financeCurrencySchema.optional(),
    monthlyEquivalentMinor: positiveAmountMinorStringSchema
      .nullable()
      .optional(),
    savingsPercent: savingsPercentSchema.nullable().optional(),
    highlights: membershipHighlightsSchema.optional(),
    isRecommended: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required.',
  });

export type UpdateMembershipPlanRequest = z.infer<
  typeof updateMembershipPlanRequestSchema
>;

/**
 * Append-only catalog audit (S11-MEM-06, #65): the live plan's list price and
 * copy right after each material change. Never read by checkout; frozen
 * subscriptions keep their own snapshot.
 */
export const membershipPlanRevisionSchema = z.object({
  id: z.string().uuid(),
  planId: z.string().uuid(),
  name: z.string(),
  billingPeriod: membershipBillingPeriodSchema,
  amountMinor: nonNegativeMoneyMinorStringSchema,
  currency: financeCurrencySchema,
  monthlyEquivalentMinor: nonNegativeMoneyMinorStringSchema.nullable(),
  savingsPercent: z.number().int().nullable(),
  highlights: z.array(z.string()),
  /** Null for the seeded/backfilled initial row or a deleted actor. */
  changedByUserId: z.string().nullable(),
  changedByName: z.string().nullable(),
  createdAt: z.string().datetime(),
});

export type MembershipPlanRevision = z.infer<
  typeof membershipPlanRevisionSchema
>;

/** GET /membership/plans/:id/history — newest first. */
export const membershipPlanHistoryResponseSchema = z.object({
  revisions: z.array(membershipPlanRevisionSchema),
});

export type MembershipPlanHistoryResponse = z.infer<
  typeof membershipPlanHistoryResponseSchema
>;

export const reorderMembershipPlansRequestSchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1),
});

export type ReorderMembershipPlansRequest = z.infer<
  typeof reorderMembershipPlansRequestSchema
>;

/**
 * Student membership checkout (S11-MEM-05, DECISIONS #65/#66).
 *
 * Selecting a plan never grants academic access: the subscription starts in
 * PENDING_PAYMENT and only a SUCCEEDED Payment flips it to ACTIVE and the
 * student to `accessScope=FULL`.
 */

export const MEMBERSHIP_SUBSCRIPTION_STATUSES = [
  'PENDING_PAYMENT',
  'ACTIVE',
  'PAST_DUE',
  'PAUSED',
  'CANCELLED',
  'EXPIRED',
] as const;
export type MembershipSubscriptionStatus =
  (typeof MEMBERSHIP_SUBSCRIPTION_STATUSES)[number];
export const membershipSubscriptionStatusSchema = z.enum(
  MEMBERSHIP_SUBSCRIPTION_STATUSES,
);

export const studentMembershipSubscriptionSchema = z.object({
  id: z.string().uuid(),
  planId: z.string().uuid(),
  status: membershipSubscriptionStatusSchema,
  planCode: z.string(),
  planName: z.string(),
  billingPeriod: membershipBillingPeriodSchema,
  amountMinor: nonNegativeMoneyMinorStringSchema,
  currency: financeCurrencySchema,
  highlights: z.array(z.string()),
  benefits: z.array(z.string()),
  currentPeriodStart: z.string().datetime().nullable(),
  currentPeriodEnd: z.string().datetime().nullable(),
  activatedAt: z.string().datetime().nullable(),
  pausedAt: z.string().datetime().nullable(),
  pausedUntil: z.string().datetime().nullable(),
  cancelledAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type StudentMembershipSubscription = z.infer<
  typeof studentMembershipSubscriptionSchema
>;

export const studentMembershipChargeSchema = z.object({
  id: z.string().uuid(),
  amountMinor: nonNegativeMoneyMinorStringSchema,
  currency: financeCurrencySchema,
  status: chargeStatusSchema,
  description: z.string().nullable(),
  periodStart: z.string().datetime().nullable(),
  periodEnd: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});

export type StudentMembershipCharge = z.infer<
  typeof studentMembershipChargeSchema
>;

/** GET /students/me/membership */
export const studentMembershipResponseSchema = z.object({
  accessScope: accessScopeSchema,
  subscription: studentMembershipSubscriptionSchema.nullable(),
  /** OPEN Charge of the current subscription (payable), if any. */
  openCharge: studentMembershipChargeSchema.nullable(),
});

export type StudentMembershipResponse = z.infer<
  typeof studentMembershipResponseSchema
>;

/** POST /students/me/membership/checkout */
export const membershipCheckoutRequestSchema = z
  .object({ planId: z.string().uuid() })
  .strict();

export type MembershipCheckoutRequest = z.infer<
  typeof membershipCheckoutRequestSchema
>;

export const membershipCheckoutResponseSchema = z.object({
  subscription: studentMembershipSubscriptionSchema,
  charge: studentMembershipChargeSchema,
});

export type MembershipCheckoutResponse = z.infer<
  typeof membershipCheckoutResponseSchema
>;

/** POST /membership/subscriptions/lapse-expired (MEM-05b) */
export const lapseExpiredMembershipsResponseSchema = z.object({
  lapsed: z.number().int().nonnegative(),
  subscriptionIds: z.array(z.string().uuid()),
});

export type LapseExpiredMembershipsResponse = z.infer<
  typeof lapseExpiredMembershipsResponseSchema
>;
