import { randomUUID } from 'node:crypto';
import type {
  AccountInvitationStore,
  AccountInvitationTokenRecord,
} from './account-invitation-store.js';

export interface InMemoryAccountInvitationStore extends AccountInvitationStore {
  all(): AccountInvitationTokenRecord[];
}

export function createInMemoryAccountInvitationStore(): InMemoryAccountInvitationStore {
  const rows = new Map<string, AccountInvitationTokenRecord>();

  return {
    all() {
      return [...rows.values()].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
      );
    },

    async create(input) {
      const record: AccountInvitationTokenRecord = {
        id: randomUUID(),
        userId: input.userId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
        usedAt: null,
        createdAt: new Date(),
      };
      rows.set(record.id, record);
      return { ...record };
    },

    async findByTokenHash(tokenHash) {
      for (const row of rows.values()) {
        if (row.tokenHash === tokenHash) return { ...row };
      }
      return null;
    },

    async markUsed(id, usedAt) {
      const row = rows.get(id);
      if (!row) return;
      rows.set(id, { ...row, usedAt });
    },

    async invalidateUnusedForUser(userId, usedAt) {
      for (const [id, row] of rows) {
        if (row.userId === userId && row.usedAt === null) {
          rows.set(id, { ...row, usedAt });
        }
      }
    },
  };
}
