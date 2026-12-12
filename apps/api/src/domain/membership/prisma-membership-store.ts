import type { Database } from '../../lib/prisma.js';
import { MembershipConflictError } from './membership-errors.js';
import type { MembershipPlanStore } from './membership-store.js';
import type { MembershipPlanRecord } from './membership-types.js';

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

export function createPrismaMembershipStore(
  database: Database,
): MembershipPlanStore {
  return {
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

    async create(data) {
      try {
        const row = await database.$transaction(async (tx) => {
          if (data.isRecommended) {
            await tx.membershipPlan.updateMany({
              where: { isRecommended: true },
              data: { isRecommended: false },
            });
          }
          return tx.membershipPlan.create({
            data: { ...data, highlights: data.highlights },
          });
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

    async update(id, patch) {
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
        return toRecord(row);
      });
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
