import { randomUUID } from 'node:crypto';
import type { Database } from '../../lib/prisma.js';
import type {
  AccountInvitationStore,
  AccountInvitationTokenRecord,
} from './account-invitation-store.js';

function mapRow(row: {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt: Date;
}): AccountInvitationTokenRecord {
  return {
    id: row.id,
    userId: row.userId,
    tokenHash: row.tokenHash,
    expiresAt: row.expiresAt,
    usedAt: row.usedAt,
    createdAt: row.createdAt,
  };
}

export function createPrismaAccountInvitationStore(
  database: Database,
): AccountInvitationStore {
  return {
    async invalidateUnusedForUser(userId, usedAt) {
      await database.accountInvitationToken.updateMany({
        where: { userId, usedAt: null },
        data: { usedAt },
      });
    },

    async create(input) {
      const row = await database.accountInvitationToken.create({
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
      const row = await database.accountInvitationToken.findUnique({
        where: { tokenHash },
      });
      return row ? mapRow(row) : null;
    },

    async markUsed(id, usedAt) {
      await database.accountInvitationToken.update({
        where: { id },
        data: { usedAt },
      });
    },
  };
}
