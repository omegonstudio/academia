import type {
  FinanceCurrency,
  MembershipBillingPeriod,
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
