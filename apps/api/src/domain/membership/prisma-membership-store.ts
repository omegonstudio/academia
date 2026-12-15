import type { Database } from '../../lib/prisma.js';
import { MembershipConflictError } from './membership-errors.js';
import type {
  MembershipPlanStore,
  MembershipSubscriptionStore,
} from './membership-store.js';
import {
  NON_TERMINAL_SUBSCRIPTION_STATUSES,
  isMaterialPlanChange,
  type MembershipPlanRecord,
  type MembershipPlanRevisionRecord,
  type MembershipSubscriptionRecord,
} from './membership-types.js';

type TxClient = Parameters<Parameters<Database['$transaction']>[0]>[0];
/** Root client or an interactive-transaction client. */
type SubscriptionDb = Pick<Database | TxClient, 'membershipSubscription'>;
type SubscriptionRow = Awaited<
  ReturnType<Database['membershipSubscription']['findFirstOrThrow']>
>;

type PlanRow = Awaited<ReturnType<Database['membershipPlan']['findFirstOrThrow']>>;

function parseHighlights(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function toRecord(row: PlanRow): MembershipPlanRecord {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    billingPeriod: row.billingPeriod,
    amountMinor: row.amountMinor,
    currency: row.currency,
    monthlyEquivalentMinor: row.monthlyEquivalentMinor,
    savingsPercent: row.savingsPercent,
    highlights: parseHighlights(row.highlights),
    isRecommended: row.isRecommended,
    sortOrder: row.sortOrder,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

type RevisionRow = Awaited<
  ReturnType<Database['membershipPlanRevision']['findFirstOrThrow']>
> & { changedBy?: { name: string | null } | null };

function toRevisionRecord(row: RevisionRow): MembershipPlanRevisionRecord {
  return {
    id: row.id,
    planId: row.planId,
    name: row.name,
    billingPeriod: row.billingPeriod,
    amountMinor: row.amountMinor,
    currency: row.currency,
    monthlyEquivalentMinor: row.monthlyEquivalentMinor,
    savingsPercent: row.savingsPercent,
    highlights: parseHighlights(row.highlights),
    changedByUserId: row.changedByUserId,
    changedByName: row.changedBy?.name ?? null,
    createdAt: row.createdAt,
  };
}

function revisionData(
  row: PlanRow,
  actorUserId: string | null,
) {
  return {
    planId: row.id,
    name: row.name,
    billingPeriod: row.billingPeriod,
    amountMinor: row.amountMinor,
    currency: row.currency,
    monthlyEquivalentMinor: row.monthlyEquivalentMinor,
    savingsPercent: row.savingsPercent,
    highlights: parseHighlights(row.highlights),
    changedByUserId: actorUserId,
  };
}

function toSubscriptionRecord(
  row: SubscriptionRow,
): MembershipSubscriptionRecord {
  return {
    id: row.id,
    studentId: row.studentId,
    planId: row.planId,
    status: row.status,
    frozenPlanCode: row.frozenPlanCode,
    frozenPlanName: row.frozenPlanName,
    frozenBillingPeriod: row.frozenBillingPeriod,
    frozenAmountMinor: row.frozenAmountMinor,
    frozenCurrency: row.frozenCurrency,
    frozenHighlights: parseHighlights(row.frozenHighlights),
    frozenBenefits: parseHighlights(row.frozenBenefits),
    currentPeriodStart: row.currentPeriodStart,
    currentPeriodEnd: row.currentPeriodEnd,
    activatedAt: row.activatedAt,
    pausedAt: row.pausedAt,
    pausedUntil: row.pausedUntil,
    cancelledAt: row.cancelledAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

const ORDER = [
  { sortOrder: 'asc' as const },
  { createdAt: 'asc' as const },
  { code: 'asc' as const },
];

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === 'P2002'
  );
}

/**
 * Subscription persistence bound to a root or transaction client, so Finance
 * can activate a subscription inside the same transaction as the Payment.
 */
export function createPrismaMembershipSubscriptionStore(
  db: SubscriptionDb,
): MembershipSubscriptionStore {
  return {
    async findSubscriptionById(id) {
      const row = await db.membershipSubscription.findUnique({ where: { id } });
      return row ? toSubscriptionRecord(row) : null;
    },

    async findOpenSubscriptionByStudent(studentId) {
      const row = await db.membershipSubscription.findFirst({
        where: {
          studentId,
          status: { in: [...NON_TERMINAL_SUBSCRIPTION_STATUSES] },
        },
      });
      return row ? toSubscriptionRecord(row) : null;
    },

    async listSubscriptionsByStudent(studentId) {
      const rows = await db.membershipSubscription.findMany({
        where: { studentId },
        orderBy: { createdAt: 'desc' },
      });
      return rows.map(toSubscriptionRecord);
    },

    async listSubscriptionsDueForLapse(now) {
      const rows = await db.membershipSubscription.findMany({
        where: {
          status: { in: ['ACTIVE', 'PAST_DUE'] },
          currentPeriodEnd: { not: null, lte: now },
        },
        orderBy: { currentPeriodEnd: 'asc' },
      });
      return rows.map(toSubscriptionRecord);
    },

    async createSubscription(data) {
      try {
        const row = await db.membershipSubscription.create({
          data: {
            studentId: data.studentId,
            planId: data.planId,
            status: 'PENDING_PAYMENT',
            frozenPlanCode: data.frozenPlanCode,
            frozenPlanName: data.frozenPlanName,
            frozenBillingPeriod: data.frozenBillingPeriod,
            frozenAmountMinor: data.frozenAmountMinor,
            frozenCurrency: data.frozenCurrency,
            frozenHighlights: data.frozenHighlights,
            frozenBenefits: data.frozenBenefits,
          },
        });
        return toSubscriptionRecord(row);
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new MembershipConflictError(
            'The student already has an open membership subscription.',
          );
        }
        throw error;
      }
    },

    async updateSubscription(id, patch) {
      try {
        const row = await db.membershipSubscription.update({
          where: { id },
          data: patch,
        });
        return toSubscriptionRecord(row);
      } catch (error) {
        if (
          typeof error === 'object' &&
          error !== null &&
          (error as { code?: unknown }).code === 'P2025'
        ) {
          return null;
        }
        throw error;
      }
    },
  };
}

export function createPrismaMembershipStore(
  database: Database,
): MembershipPlanStore & MembershipSubscriptionStore {
  return {
    ...createPrismaMembershipSubscriptionStore(database),
    async list() {
      const rows = await database.membershipPlan.findMany({ orderBy: ORDER });
      return rows.map(toRecord);
    },

    async findById(id) {
      const row = await database.membershipPlan.findUnique({ where: { id } });
      return row ? toRecord(row) : null;
    },

    async findByCode(code) {
      const row = await database.membershipPlan.findUnique({ where: { code } });
      return row ? toRecord(row) : null;
    },

    async create(data, actorUserId = null) {
      try {
        const row = await database.$transaction(async (tx) => {
          if (data.isRecommended) {
            await tx.membershipPlan.updateMany({
              where: { isRecommended: true },
              data: { isRecommended: false },
            });
          }
          const created = await tx.membershipPlan.create({
            data: { ...data, highlights: data.highlights },
          });
          await tx.membershipPlanRevision.create({
            data: revisionData(created, actorUserId),
          });
          return created;
        });
        return toRecord(row);
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new MembershipConflictError(
            `A membership plan with code "${data.code}" already exists.`,
          );
        }
        throw error;
      }
    },

    async update(id, patch, actorUserId = null) {
      return database.$transaction(async (tx) => {
        const existing = await tx.membershipPlan.findUnique({ where: { id } });
        if (!existing) return null;
        if (patch.isRecommended === true) {
          await tx.membershipPlan.updateMany({
            where: { isRecommended: true, NOT: { id } },
            data: { isRecommended: false },
          });
        }
        const row = await tx.membershipPlan.update({
          where: { id },
          data: patch,
        });
        if (isMaterialPlanChange(toRecord(existing), toRecord(row))) {
          await tx.membershipPlanRevision.create({
            data: revisionData(row, actorUserId),
          });
        }
        return toRecord(row);
      });
    },

    async listRevisions(planId) {
      const rows = await database.membershipPlanRevision.findMany({
        where: { planId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: { changedBy: { select: { name: true } } },
      });
      return rows.map(toRevisionRecord);
    },

    async reorder(orderedIds) {
      return database.$transaction(async (tx) => {
        await Promise.all(
          orderedIds.map((id, index) =>
            tx.membershipPlan.update({
              where: { id },
              data: { sortOrder: index },
            }),
          ),
        );
        const rows = await tx.membershipPlan.findMany({ orderBy: ORDER });
        return rows.map(toRecord);
      });
    },
  };
}
