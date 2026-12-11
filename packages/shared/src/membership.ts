import { z } from 'zod';
import {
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

export const reorderMembershipPlansRequestSchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1),
});

export type ReorderMembershipPlansRequest = z.infer<
  typeof reorderMembershipPlansRequestSchema
>;
