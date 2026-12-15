import { randomUUID } from 'node:crypto';
import type {
  PasswordResetStore,
  PasswordResetTokenRecord,
} from './password-reset-store.js';

export interface InMemoryPasswordResetStore extends PasswordResetStore {
  all(): PasswordResetTokenRecord[];
}

export function createInMemoryPasswordResetStore(): InMemoryPasswordResetStore {
  const rows = new Map<string, PasswordResetTokenRecord>();

  return {
    all() {
      return [...rows.values()].map((row) => ({ ...row }));
    },

    async invalidateUnusedForUser(userId, at) {
      for (const [id, row] of rows) {
        if (row.userId === userId && row.usedAt === null) {
          rows.set(id, { ...row, usedAt: at });
        }
      }
    },

    async create(input) {
      const record: PasswordResetTokenRecord = {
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

    async markUsed(id, at) {
      const row = rows.get(id);
      if (!row) throw new Error(`password reset token ${id} not found`);
      rows.set(id, { ...row, usedAt: at });
    },
  };
}
