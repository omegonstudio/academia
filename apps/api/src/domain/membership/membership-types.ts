import type {
  FinanceCurrency,
  MembershipBillingPeriod,
  MembershipSubscriptionStatus,
} from '@academia/shared';

/** Live catalog row (#65). Money is bigint minor units, never floats. */
export interface MembershipPlanRecord {
  id: string;
  code: string;
  name: string;
  billingPeriod: MembershipBillingPeriod;
  amountMinor: bigint;
  currency: FinanceCurrency;
  monthlyEquivalentMinor: bigint | null;
  savingsPercent: number | null;
  highlights: string[];
  isRecommended: boolean;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/** Fully-resolved values persisted on create. */
export interface MembershipPlanCreateData {
  code: string;
  name: string;
  billingPeriod: MembershipBillingPeriod;
  amountMinor: bigint;
  currency: FinanceCurrency;
  monthlyEquivalentMinor: bigint | null;
  savingsPercent: number | null;
  highlights: string[];
  isRecommended: boolean;
  sortOrder: number;
  isActive: boolean;
}

/** `code` and `billingPeriod` are immutable. */
export type MembershipPlanPatch = Partial<
  Omit<MembershipPlanCreateData, 'code' | 'billingPeriod' | 'sortOrder'>
>;

export interface CreateMembershipPlanInput {
  code: string;
  name: string;
  billingPeriod: MembershipBillingPeriod;
  amountMinor: bigint;
  currency?: FinanceCurrency;
  monthlyEquivalentMinor?: bigint | null;
  savingsPercent?: number | null;
  highlights?: string[];
  isRecommended?: boolean;
  isActive?: boolean;
}

export interface UpdateMembershipPlanInput {
  name?: string;
  amountMinor?: bigint;
  currency?: FinanceCurrency;
  monthlyEquivalentMinor?: bigint | null;
  savingsPercent?: number | null;
  highlights?: string[];
  isRecommended?: boolean;
}

/** Subscription states that count toward "one open contract per student". */
export const NON_TERMINAL_SUBSCRIPTION_STATUSES: readonly MembershipSubscriptionStatus[] =
  ['PENDING_PAYMENT', 'ACTIVE', 'PAST_DUE', 'PAUSED'];

export function isNonTerminalSubscriptionStatus(
  status: MembershipSubscriptionStatus,
): boolean {
  return NON_TERMINAL_SUBSCRIPTION_STATUSES.includes(status);
}

/** Student contract with fields frozen at checkout (#65). */
export interface MembershipSubscriptionRecord {
  id: string;
  studentId: string;
  planId: string;
  status: MembershipSubscriptionStatus;
  frozenPlanCode: string;
  frozenPlanName: string;
  frozenBillingPeriod: MembershipBillingPeriod;
  frozenAmountMinor: bigint;
  frozenCurrency: FinanceCurrency;
  frozenHighlights: string[];
  frozenBenefits: string[];
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
  activatedAt: Date | null;
  pausedAt: Date | null;
  pausedUntil: Date | null;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MembershipSubscriptionCreateData {
  studentId: string;
  planId: string;
  frozenPlanCode: string;
  frozenPlanName: string;
  frozenBillingPeriod: MembershipBillingPeriod;
  frozenAmountMinor: bigint;
  frozenCurrency: FinanceCurrency;
  frozenHighlights: string[];
  frozenBenefits: string[];
}

export type MembershipSubscriptionPatch = Partial<
  Pick<
    MembershipSubscriptionRecord,
    | 'status'
    | 'currentPeriodStart'
    | 'currentPeriodEnd'
    | 'activatedAt'
    | 'pausedAt'
    | 'pausedUntil'
    | 'cancelledAt'
  >
>;
