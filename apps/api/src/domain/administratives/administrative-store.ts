import type { FinanceCurrency } from '@academia/shared';
import { splitDisplayName } from '@academia/shared';
import type { Database } from '../../lib/prisma.js';
import {
  AdministrativeDeleteBlockedError,
  type AdministrativeRecord,
  type AdministrativeStore,
} from './administrative-service.js';

function mapRow(row: {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  salaryAmountMinor: bigint | null;
  salaryCurrency: FinanceCurrency | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  user: { email: string };
}): AdministrativeRecord {
  return {
    id: row.id,
    userId: row.userId,
    email: row.user.email,
    firstName: row.firstName,
    lastName: row.lastName,
    salaryAmountMinor: row.salaryAmountMinor,
    salaryCurrency: row.salaryCurrency,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

const includeUser = { user: { select: { email: true } } } as const;

export function createAdministrativeStore(
  database: Database,
): AdministrativeStore {
  return {
    async list() {
      // Ensure every ADMINISTRATIVE user has a profile (legacy accounts).
      const users = await database.user.findMany({
        where: { role: 'ADMINISTRATIVE' },
        select: {
          id: true,
          email: true,
          name: true,
          isActive: true,
          administrativeProfile: { select: { id: true } },
        },
      });
      for (const user of users) {
        if (user.administrativeProfile) continue;
        const names = splitDisplayName(user.name);
        await database.administrativeProfile.create({
          data: {
            userId: user.id,
            firstName: names.firstName,
            lastName: names.lastName,
            isActive: user.isActive,
          },
        });
      }

      const rows = await database.administrativeProfile.findMany({
        include: includeUser,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      });
      return rows.map(mapRow);
    },

    async findById(id) {
      const row = await database.administrativeProfile.findUnique({
        where: { id },
        include: includeUser,
      });
      return row ? mapRow(row) : null;
    },

    async ensureForUser(input) {
      const existing = await database.administrativeProfile.findUnique({
        where: { userId: input.userId },
        include: includeUser,
      });
      if (existing) {
        const updated = await database.administrativeProfile.update({
          where: { id: existing.id },
          data: {
            firstName: input.firstName,
            lastName: input.lastName,
            salaryAmountMinor: input.salaryAmountMinor,
            salaryCurrency: input.salaryCurrency,
            isActive: input.isActive,
          },
          include: includeUser,
        });
        await database.user.update({
          where: { id: input.userId },
          data: {
            name: `${input.firstName} ${input.lastName}`.trim(),
            isActive: input.isActive,
          },
        });
        return mapRow(updated);
      }

      const created = await database.administrativeProfile.create({
        data: {
          userId: input.userId,
          firstName: input.firstName,
          lastName: input.lastName,
          salaryAmountMinor: input.salaryAmountMinor,
          salaryCurrency: input.salaryCurrency,
          isActive: input.isActive,
        },
        include: includeUser,
      });
      await database.user.update({
        where: { id: input.userId },
        data: {
          name: `${input.firstName} ${input.lastName}`.trim(),
          isActive: input.isActive,
        },
      });
      return mapRow(created);
    },

    async update(id, patch) {
      const data: {
        firstName?: string;
        lastName?: string;
        isActive?: boolean;
        salaryAmountMinor?: bigint | null;
        salaryCurrency?: FinanceCurrency | null;
      } = {};
      if (patch.firstName !== undefined) data.firstName = patch.firstName;
      if (patch.lastName !== undefined) data.lastName = patch.lastName;
      if (patch.isActive !== undefined) data.isActive = patch.isActive;
      if (patch.salaryAmountMinor !== undefined) {
        data.salaryAmountMinor = patch.salaryAmountMinor;
      }
      if (patch.salaryCurrency !== undefined) {
        data.salaryCurrency = patch.salaryCurrency;
      }

      const updated = await database.$transaction(async (tx) => {
        const profile = await tx.administrativeProfile.update({
          where: { id },
          data,
          include: includeUser,
        });
        const userPatch: { name?: string; isActive?: boolean } = {};
        if (patch.firstName !== undefined || patch.lastName !== undefined) {
          userPatch.name = `${profile.firstName} ${profile.lastName}`.trim();
        }
        if (patch.isActive !== undefined) {
          userPatch.isActive = patch.isActive;
        }
        if (Object.keys(userPatch).length > 0) {
          await tx.user.update({
            where: { id: profile.userId },
            data: userPatch,
          });
        }
        return profile;
      });
      return mapRow(updated);
    },

    async softDelete(id) {
      const updated = await database.$transaction(async (tx) => {
        const profile = await tx.administrativeProfile.update({
          where: { id },
          data: { isActive: false },
          include: includeUser,
        });
        await tx.user.update({
          where: { id: profile.userId },
          data: { isActive: false },
        });
        return profile;
      });
      return mapRow(updated);
    },

    async hardDelete(id) {
      const existing = await database.administrativeProfile.findUnique({
        where: { id },
        select: { userId: true },
      });
      if (!existing) return;
      try {
        await database.$transaction(async (tx) => {
          await tx.administrativeProfile.delete({ where: { id } });
          await tx.user.delete({ where: { id: existing.userId } });
        });
      } catch (error) {
        const code =
          error && typeof error === 'object' && 'code' in error
            ? String((error as { code: unknown }).code)
            : '';
        if (code === 'P2003' || code === 'P2014') {
          throw new AdministrativeDeleteBlockedError();
        }
        throw error;
      }
    },
  };
}
