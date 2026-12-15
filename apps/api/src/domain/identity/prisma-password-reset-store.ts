import { randomUUID } from 'node:crypto';
import type { Database } from '../../lib/prisma.js';
import type {
  PasswordResetStore,
  PasswordResetTokenRecord,
} from './password-reset-store.js';

function mapRow(row: {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt: Date;
}): PasswordResetTokenRecord {
  return {
    id: row.id,
    userId: row.userId,
    tokenHash: row.tokenHash,
    expiresAt: row.expiresAt,
    usedAt: row.usedAt,
    createdAt: row.createdAt,
  };
}

export function createPrismaPasswordResetStore(
  database: Database,
): PasswordResetStore {
  return {
    async invalidateUnusedForUser(userId, at) {
      await database.passwordResetToken.updateMany({
        where: { userId, usedAt: null },
        data: { usedAt: at },
      });
    },

    async create(input) {
      const row = await database.passwordResetToken.create({
        data: {
          id: randomUUID(),
          userId: input.userId,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
        },
      });
      return mapRow(row);
    },

    async findByTokenHash(tokenHash) {
      const row = await database.passwordResetToken.findUnique({
        where: { tokenHash },
      });
      return row ? mapRow(row) : null;
    },

    async markUsed(id, at) {
      await database.passwordResetToken.update({
        where: { id },
        data: { usedAt: at },
      });
    },
  };
}
