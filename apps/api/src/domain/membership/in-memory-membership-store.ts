import { randomUUID } from 'node:crypto';
import { MembershipConflictError } from './membership-errors.js';
import type { MembershipPlanStore } from './membership-store.js';
import type { MembershipPlanRecord } from './membership-types.js';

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

export function createInMemoryMembershipStore(): MembershipPlanStore & {
  clear(): void;
} {
  const rows = new Map<string, MembershipPlanRecord>();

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

    async create(data) {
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
      return copy(record);
    },

    async update(id, patch) {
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
      return copy(next);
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
