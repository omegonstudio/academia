import type { MembershipPlan as ApiMembershipPlan } from '@academia/shared';
import type {
  MembershipBillingPeriod,
  MembershipPlan,
} from './membership-plans';

/**
 * Adapters between the API catalog (minor-unit strings, DECISIONS #65) and
 * the Nivel Plata UI model (major-unit numbers, display only).
 */

const PERIOD_MAP: Record<ApiMembershipPlan['billingPeriod'], MembershipBillingPeriod> =
  {
    MONTH: 'month',
    QUARTER: 'quarter',
    YEAR: 'year',
  };

export const MEMBERSHIP_PERIOD_LABELS: Record<
  ApiMembershipPlan['billingPeriod'],
  string
> = {
  MONTH: 'Mensual',
  QUARTER: 'Trimestral',
  YEAR: 'Anual',
};

/** Minor units (string) → major units, for display only (never for writes). */
export function minorToMajor(minor: string): number {
  return Number(minor) / 100;
}

/** Minor units → editable decimal text, e.g. "3100" → "31,00". Exact. */
export function minorToInput(minor: string): string {
  const padded = minor.padStart(3, '0');
  return `${padded.slice(0, -2)},${padded.slice(-2)}`;
}

/**
 * Editable decimal text → minor units string, or null when invalid.
 * Accepts "31", "31,5", "31.50"; rejects negatives, 3+ decimals and zero.
 */
export function parseAmountInputToMinor(raw: string): string | null {
  const match = /^(\d{1,10})(?:[.,](\d{1,2}))?$/.exec(raw.trim());
  if (!match) return null;
  const whole = match[1]!;
  const fraction = (match[2] ?? '').padEnd(2, '0');
  const minor = BigInt(`${whole}${fraction}`);
  return minor > 0n ? minor.toString(10) : null;
}

export function apiPlanToUiPlan(plan: ApiMembershipPlan): MembershipPlan {
  return {
    id: plan.code,
    planId: plan.id,
    name: plan.name,
    price: minorToMajor(plan.amountMinor),
    currency: plan.currency,
    billingPeriod: PERIOD_MAP[plan.billingPeriod],
    ...(plan.monthlyEquivalentMinor !== null
      ? { monthlyEquivalent: minorToMajor(plan.monthlyEquivalentMinor) }
      : {}),
    ...(plan.savingsPercent !== null
      ? { savingsPercent: plan.savingsPercent }
      : {}),
    highlighted: plan.isRecommended,
    highlights: plan.highlights,
  };
}
