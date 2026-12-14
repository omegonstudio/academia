import { randomUUID } from 'node:crypto';
import { MembershipConflictError } from './membership-errors.js';
import type {
  MembershipPlanStore,
  MembershipSubscriptionStore,
} from './membership-store.js';
import {
  isMaterialPlanChange,
  isNonTerminalSubscriptionStatus,
  toRevisionSnapshot,
  type MembershipPlanRecord,
  type MembershipPlanRevisionRecord,
  type MembershipSubscriptionRecord,
} from './membership-types.js';

function sorted(rows: Iterable<MembershipPlanRecord>): MembershipPlanRecord[] {
  return [...rows].sort(
    (a, b) =>
      a.sortOrder - b.sortOrder ||
      a.createdAt.getTime() - b.createdAt.getTime() ||
      a.code.localeCompare(b.code),
  );
}

function copy(row: MembershipPlanRecord): MembershipPlanRecord {
  return { ...row, highlights: [...row.highlights] };
}

function copySubscription(
  row: MembershipSubscriptionRecord,
): MembershipSubscriptionRecord {
  return {
    ...row,
    frozenHighlights: [...row.frozenHighlights],
    frozenBenefits: [...row.frozenBenefits],
  };
}

export function createInMemoryMembershipStore(): MembershipPlanStore &
  MembershipSubscriptionStore & {
    clear(): void;
  } {
  const rows = new Map<string, MembershipPlanRecord>();
  const subscriptions = new Map<string, MembershipSubscriptionRecord>();
  /** Insertion order == chronological order. */
  const revisions: MembershipPlanRevisionRecord[] = [];

  function appendRevision(
    plan: MembershipPlanRecord,
    actorUserId: string | null,
  ): void {
    revisions.push({
      id: randomUUID(),
      planId: plan.id,
      ...toRevisionSnapshot(plan),
      changedByUserId: actorUserId,
      changedByName: null,
      createdAt: new Date(),
    });
  }

  function clearRecommendedExcept(id: string): void {
    for (const [key, row] of rows) {
      if (key !== id && row.isRecommended) {
        rows.set(key, { ...row, isRecommended: false, updatedAt: new Date() });
      }
    }
  }

  return {
    clear() {
      rows.clear();
      subscriptions.clear();
      revisions.length = 0;
    },

    async findSubscriptionById(id) {
      const row = subscriptions.get(id);
      return row ? copySubscription(row) : null;
    },

    async findOpenSubscriptionByStudent(studentId) {
      for (const row of subscriptions.values()) {
        if (
          row.studentId === studentId &&
          isNonTerminalSubscriptionStatus(row.status)
        ) {
          return copySubscription(row);
        }
      }
      return null;
    },

    async listSubscriptionsByStudent(studentId) {
      return [...subscriptions.values()]
        .filter((row) => row.studentId === studentId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .map(copySubscription);
    },

    async listSubscriptionsDueForLapse(now) {
      return [...subscriptions.values()]
        .filter(
          (row) =>
            (row.status === 'ACTIVE' || row.status === 'PAST_DUE') &&
            row.currentPeriodEnd !== null &&
            row.currentPeriodEnd.getTime() <= now.getTime(),
        )
        .sort(
          (a, b) =>
            a.currentPeriodEnd!.getTime() - b.currentPeriodEnd!.getTime(),
        )
        .map(copySubscription);
    },

    async createSubscription(data) {
      for (const row of subscriptions.values()) {
        if (
          row.studentId === data.studentId &&
          isNonTerminalSubscriptionStatus(row.status)
        ) {
          throw new MembershipConflictError(
            'The student already has an open membership subscription.',
          );
        }
      }
      const now = new Date();
      const record: MembershipSubscriptionRecord = {
        id: randomUUID(),
        status: 'PENDING_PAYMENT',
        ...data,
        frozenHighlights: [...data.frozenHighlights],
        frozenBenefits: [...data.frozenBenefits],
        currentPeriodStart: null,
        currentPeriodEnd: null,
        activatedAt: null,
        pausedAt: null,
        pausedUntil: null,
        cancelledAt: null,
        createdAt: now,
        updatedAt: now,
      };
      subscriptions.set(record.id, record);
      return copySubscription(record);
    },

    async updateSubscription(id, patch) {
      const existing = subscriptions.get(id);
      if (!existing) return null;
      const next: MembershipSubscriptionRecord = {
        ...existing,
        ...patch,
        updatedAt: new Date(),
      };
      subscriptions.set(id, next);
      return copySubscription(next);
    },

    async list() {
      return sorted(rows.values()).map(copy);
    },

    async findById(id) {
      const row = rows.get(id);
      return row ? copy(row) : null;
    },

    async findByCode(code) {
      for (const row of rows.values()) {
        if (row.code === code) return copy(row);
      }
      return null;
    },

    async create(data, actorUserId = null) {
      for (const row of rows.values()) {
        if (row.code === data.code) {
          throw new MembershipConflictError(
            `A membership plan with code "${data.code}" already exists.`,
          );
        }
      }
      const now = new Date();
      const record: MembershipPlanRecord = {
        id: randomUUID(),
        ...data,
        highlights: [...data.highlights],
        createdAt: now,
        updatedAt: now,
      };
      if (record.isRecommended) clearRecommendedExcept(record.id);
      rows.set(record.id, record);
      appendRevision(record, actorUserId);
      return copy(record);
    },

    async update(id, patch, actorUserId = null) {
      const existing = rows.get(id);
      if (!existing) return null;
      const next: MembershipPlanRecord = {
        ...existing,
        ...patch,
        highlights: patch.highlights
          ? [...patch.highlights]
          : [...existing.highlights],
        updatedAt: new Date(),
      };
      if (next.isRecommended) clearRecommendedExcept(id);
      rows.set(id, next);
      if (isMaterialPlanChange(existing, next)) appendRevision(next, actorUserId);
      return copy(next);
    },

    async listRevisions(planId) {
      return revisions
        .filter((revision) => revision.planId === planId)
        .reverse()
        .map((revision) => ({
          ...revision,
          highlights: [...revision.highlights],
        }));
    },

    async reorder(orderedIds) {
      orderedIds.forEach((id, index) => {
        const row = rows.get(id);
        if (row) rows.set(id, { ...row, sortOrder: index });
      });
      return sorted(rows.values()).map(copy);
    },
  };
}
