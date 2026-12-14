import {
  moneyMinorToString,
  type MembershipPlan,
  type MembershipPlanRevision,
  type StudentMembershipCharge,
  type StudentMembershipSubscription,
} from '@academia/shared';
import type { ChargeRecord } from '../finance/finance-types.js';
import type {
  MembershipPlanRecord,
  MembershipPlanRevisionRecord,
  MembershipSubscriptionRecord,
} from './membership-types.js';

export function toMembershipPlanDto(
  record: MembershipPlanRecord,
): MembershipPlan {
  return {
    id: record.id,
    code: record.code,
    name: record.name,
    billingPeriod: record.billingPeriod,
    amountMinor: moneyMinorToString(record.amountMinor),
    currency: record.currency,
    monthlyEquivalentMinor:
      record.monthlyEquivalentMinor === null
        ? null
        : moneyMinorToString(record.monthlyEquivalentMinor),
    savingsPercent: record.savingsPercent,
    highlights: [...record.highlights],
    isRecommended: record.isRecommended,
    sortOrder: record.sortOrder,
    isActive: record.isActive,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toMembershipPlanRevisionDto(
  record: MembershipPlanRevisionRecord,
): MembershipPlanRevision {
  return {
    id: record.id,
    planId: record.planId,
    name: record.name,
    billingPeriod: record.billingPeriod,
    amountMinor: moneyMinorToString(record.amountMinor),
    currency: record.currency,
    monthlyEquivalentMinor:
      record.monthlyEquivalentMinor === null
        ? null
        : moneyMinorToString(record.monthlyEquivalentMinor),
    savingsPercent: record.savingsPercent,
    highlights: [...record.highlights],
    changedByUserId: record.changedByUserId,
    changedByName: record.changedByName,
    createdAt: record.createdAt.toISOString(),
  };
}

export function toStudentMembershipSubscriptionDto(
  record: MembershipSubscriptionRecord,
): StudentMembershipSubscription {
  const iso = (value: Date | null) => (value ? value.toISOString() : null);
  return {
    id: record.id,
    planId: record.planId,
    status: record.status,
    planCode: record.frozenPlanCode,
    planName: record.frozenPlanName,
    billingPeriod: record.frozenBillingPeriod,
    amountMinor: moneyMinorToString(record.frozenAmountMinor),
    currency: record.frozenCurrency,
    highlights: [...record.frozenHighlights],
    benefits: [...record.frozenBenefits],
    currentPeriodStart: iso(record.currentPeriodStart),
    currentPeriodEnd: iso(record.currentPeriodEnd),
    activatedAt: iso(record.activatedAt),
    pausedAt: iso(record.pausedAt),
    pausedUntil: iso(record.pausedUntil),
    cancelledAt: iso(record.cancelledAt),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toStudentMembershipChargeDto(
  charge: ChargeRecord,
): StudentMembershipCharge {
  return {
    id: charge.id,
    amountMinor: moneyMinorToString(charge.amountMinor),
    currency: charge.currency,
    status: charge.status,
    description: charge.description,
    periodStart: charge.periodStart ? charge.periodStart.toISOString() : null,
    periodEnd: charge.periodEnd ? charge.periodEnd.toISOString() : null,
    createdAt: charge.createdAt.toISOString(),
  };
}
