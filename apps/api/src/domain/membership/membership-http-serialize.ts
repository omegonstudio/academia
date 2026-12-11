import {
  moneyMinorToString,
  type MembershipPlan,
} from '@academia/shared';
import type { MembershipPlanRecord } from './membership-types.js';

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
