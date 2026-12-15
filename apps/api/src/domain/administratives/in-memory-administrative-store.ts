import { randomUUID } from 'node:crypto';
import type { FinanceCurrency } from '@academia/shared';
import type {
  AdministrativeRecord,
  AdministrativeStore,
} from './administrative-service.js';

export interface InMemoryAdministrativeStore extends AdministrativeStore {
  clear(): void;
}

export function createInMemoryAdministrativeStore(deps?: {
  updateUser?: (
    id: string,
    patch: { name?: string; isActive?: boolean },
  ) => void;
  deleteUser?: (id: string) => void;
}): InMemoryAdministrativeStore {
  const byId = new Map<string, AdministrativeRecord>();

  function clone(row: AdministrativeRecord): AdministrativeRecord {
    return {
      ...row,
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt),
    };
  }

  function syncUser(
    userId: string,
    patch: { name?: string; isActive?: boolean },
  ) {
    if (!deps?.updateUser) return;
    if (patch.name === undefined && patch.isActive === undefined) return;
    deps.updateUser(userId, patch);
  }

  return {
    clear() {
      byId.clear();
    },

    async list() {
      return [...byId.values()]
        .map(clone)
        .sort((a, b) =>
          a.lastName === b.lastName
            ? a.firstName.localeCompare(b.firstName)
            : a.lastName.localeCompare(b.lastName),
        );
    },

    async findById(id) {
      const row = byId.get(id);
      return row ? clone(row) : null;
    },

    async ensureForUser(input) {
      for (const row of byId.values()) {
        if (row.userId === input.userId) {
          const next: AdministrativeRecord = {
            ...row,
            firstName: input.firstName,
            lastName: input.lastName,
            salaryAmountMinor: input.salaryAmountMinor,
            salaryCurrency: input.salaryCurrency,
            isActive: input.isActive,
            email: input.email,
            updatedAt: new Date(),
          };
          byId.set(row.id, next);
          syncUser(input.userId, {
            name: `${input.firstName} ${input.lastName}`.trim(),
            isActive: input.isActive,
          });
          return clone(next);
        }
      }
      const now = new Date();
      const record: AdministrativeRecord = {
        id: randomUUID(),
        userId: input.userId,
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        salaryAmountMinor: input.salaryAmountMinor,
        salaryCurrency: input.salaryCurrency as FinanceCurrency | null,
        isActive: input.isActive,
        createdAt: now,
        updatedAt: now,
      };
      byId.set(record.id, record);
      syncUser(input.userId, {
        name: `${input.firstName} ${input.lastName}`.trim(),
        isActive: input.isActive,
      });
      return clone(record);
    },

    async update(id, patch) {
      const current = byId.get(id);
      if (!current) throw new Error('missing');
      const next: AdministrativeRecord = {
        ...current,
        firstName: patch.firstName ?? current.firstName,
        lastName: patch.lastName ?? current.lastName,
        isActive: patch.isActive ?? current.isActive,
        salaryAmountMinor:
          patch.salaryAmountMinor !== undefined
            ? patch.salaryAmountMinor
            : current.salaryAmountMinor,
        salaryCurrency:
          patch.salaryCurrency !== undefined
            ? patch.salaryCurrency
            : current.salaryCurrency,
        updatedAt: new Date(),
      };
      byId.set(id, next);
      const userPatch: { name?: string; isActive?: boolean } = {};
      if (patch.firstName !== undefined || patch.lastName !== undefined) {
        userPatch.name = `${next.firstName} ${next.lastName}`.trim();
      }
      if (patch.isActive !== undefined) {
        userPatch.isActive = patch.isActive;
      }
      syncUser(next.userId, userPatch);
      return clone(next);
    },

    async softDelete(id) {
      return this.update(id, { isActive: false });
    },

    async hardDelete(id) {
      const current = byId.get(id);
      if (!current) return;
      byId.delete(id);
      deps?.deleteUser?.(current.userId);
    },
  };
}
