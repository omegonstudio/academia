import type {
  FrozenAcademyPercentage,
  TeacherAvailability,
  TeacherLevel,
} from '@academia/shared';
import { isFrozenAcademyPercentage, sortTeacherLevels } from '@academia/shared';
import { normalizeEmail } from '../identity/user-repository.js';
import type { Database } from '../../lib/prisma.js';
import {
  TeacherDeleteBlockedError,
  type TeacherRecord,
  type TeacherStore,
} from './teacher-service.js';
import { isPrismaForeignKeyError } from '../../lib/prisma-errors.js';

function mapOverride(value: number | null): FrozenAcademyPercentage | null {
  if (value === null) return null;
  if (!isFrozenAcademyPercentage(value)) {
    throw new Error(`Invalid academy_percentage_override in DB: ${value}`);
  }
  return value;
}

function mapRow(row: {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  availability: string;
  academyPercentageOverride: number | null;
  avatarStorageKey: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  user: { email: string };
  cefrLevels: { level: string }[];
}): TeacherRecord {
  return {
    id: row.id,
    userId: row.userId,
    email: row.user.email,
    firstName: row.firstName,
    lastName: row.lastName,
    levels: sortTeacherLevels(
      row.cefrLevels.map((entry) => entry.level as TeacherLevel),
    ),
    availability: row.availability as TeacherAvailability,
    academyPercentageOverride: mapOverride(row.academyPercentageOverride),
    avatarStorageKey: row.avatarStorageKey,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

const teacherInclude = {
  user: { select: { email: true } },
  cefrLevels: { select: { level: true } },
} as const;

async function replaceLevels(
  tx: {
    teacherCefrLevel: {
      deleteMany: (args: { where: { teacherId: string } }) => Promise<unknown>;
      createMany: (args: {
        data: { teacherId: string; level: string }[];
      }) => Promise<unknown>;
    };
  },
  teacherId: string,
  levels: TeacherLevel[],
) {
  await tx.teacherCefrLevel.deleteMany({ where: { teacherId } });
  await tx.teacherCefrLevel.createMany({
    data: levels.map((level) => ({ teacherId, level })),
  });
}

export function createTeacherStore(database: Database): TeacherStore {
  return {
    async list() {
      const rows = await database.teacher.findMany({
        include: teacherInclude,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      });
      return rows.map(mapRow);
    },

    async findById(id) {
      const row = await database.teacher.findUnique({
        where: { id },
        include: teacherInclude,
      });
      return row ? mapRow(row) : null;
    },

    async findByUserId(userId) {
      const row = await database.teacher.findUnique({
        where: { userId },
        include: teacherInclude,
      });
      return row ? mapRow(row) : null;
    },

    async findUserByEmail(email) {
      const normalized = normalizeEmail(email);
      const user = await database.user.findUnique({
        where: { email: normalized },
        select: {
          id: true,
          email: true,
          role: true,
          teacher: { select: { id: true } },
        },
      });
      if (!user) return null;
      return {
        id: user.id,
        email: user.email,
        role: user.role,
        hasTeacher: user.teacher !== null,
      };
    },

    async createWithNewUser(input) {
      const displayName = `${input.firstName} ${input.lastName}`.trim();
      const levels = sortTeacherLevels(input.levels);
      const created = await database.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email: normalizeEmail(input.email),
            name: displayName,
            passwordHash: input.passwordHash,
            role: 'TEACHER',
            isActive: input.userIsActive ?? input.isActive,
          },
        });
        const teacher = await tx.teacher.create({
          data: {
            userId: user.id,
            firstName: input.firstName,
            lastName: input.lastName,
            availability: input.availability,
            academyPercentageOverride: input.academyPercentageOverride ?? null,
            isActive: input.isActive,
          },
        });
        await replaceLevels(tx, teacher.id, levels);
        return tx.teacher.findUniqueOrThrow({
          where: { id: teacher.id },
          include: teacherInclude,
        });
      });
      return mapRow(created);
    },

    async createForExistingUser(input) {
      const displayName = `${input.firstName} ${input.lastName}`.trim();
      const levels = sortTeacherLevels(input.levels);
      const created = await database.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: input.userId },
          data: {
            name: displayName,
            isActive: input.isActive,
          },
        });
        const teacher = await tx.teacher.create({
          data: {
            userId: input.userId,
            firstName: input.firstName,
            lastName: input.lastName,
            availability: input.availability,
            academyPercentageOverride: input.academyPercentageOverride ?? null,
            isActive: input.isActive,
          },
        });
        await replaceLevels(tx, teacher.id, levels);
        return tx.teacher.findUniqueOrThrow({
          where: { id: teacher.id },
          include: teacherInclude,
        });
      });
      return mapRow(created);
    },

    async update(id, patch) {
      const data: {
        firstName?: string;
        lastName?: string;
        availability?: string;
        academyPercentageOverride?: number | null;
        avatarStorageKey?: string | null;
        isActive?: boolean;
      } = {};
      if (patch.firstName !== undefined) data.firstName = patch.firstName;
      if (patch.lastName !== undefined) data.lastName = patch.lastName;
      if (patch.availability !== undefined) {
        data.availability = patch.availability;
      }
      if (patch.academyPercentageOverride !== undefined) {
        data.academyPercentageOverride = patch.academyPercentageOverride;
      }
      if (patch.avatarStorageKey !== undefined) {
        data.avatarStorageKey = patch.avatarStorageKey;
      }
      if (patch.isActive !== undefined) data.isActive = patch.isActive;

      const updated = await database.$transaction(async (tx) => {
        const teacher = await tx.teacher.update({
          where: { id },
          data,
        });

        if (patch.levels !== undefined) {
          await replaceLevels(tx, id, sortTeacherLevels(patch.levels));
        }

        const userPatch: { name?: string; isActive?: boolean } = {};
        if (patch.firstName !== undefined || patch.lastName !== undefined) {
          userPatch.name = `${teacher.firstName} ${teacher.lastName}`.trim();
        }
        if (patch.isActive !== undefined) {
          userPatch.isActive = patch.isActive;
        }
        if (Object.keys(userPatch).length > 0) {
          await tx.user.update({
            where: { id: teacher.userId },
            data: userPatch,
          });
        }

        return tx.teacher.findUniqueOrThrow({
          where: { id },
          include: teacherInclude,
        });
      });
      return mapRow(updated);
    },

    async softDelete(id) {
      const updated = await database.$transaction(async (tx) => {
        const teacher = await tx.teacher.update({
          where: { id },
          data: { isActive: false },
          include: teacherInclude,
        });
        await tx.user.update({
          where: { id: teacher.userId },
          data: { isActive: false },
        });
        return teacher;
      });
      return mapRow(updated);
    },

    async hardDelete(id) {
      const existing = await database.teacher.findUnique({
        where: { id },
        select: { userId: true },
      });
      if (!existing) return;

      const [
        groups,
        auxiliaries,
        assignments,
        allocations,
        settlements,
        onlineCourses,
        privateOffers,
        privateBookings,
      ] = await Promise.all([
        database.group.count({ where: { teacherId: id } }),
        database.groupAuxiliaryTeacher.count({ where: { teacherId: id } }),
        database.teacherAssignment.count({ where: { teacherId: id } }),
        database.revenueAllocation.count({ where: { teacherId: id } }),
        database.teacherSettlement.count({ where: { teacherId: id } }),
        database.onlineCourse.count({ where: { authorTeacherId: id } }),
        database.teacherPrivateOffer.count({ where: { teacherId: id } }),
        database.privateClassBooking.count({ where: { teacherId: id } }),
      ]);
      if (
        groups +
          auxiliaries +
          assignments +
          allocations +
          settlements +
          onlineCourses +
          privateOffers +
          privateBookings >
        0
      ) {
        throw new TeacherDeleteBlockedError();
      }

      try {
        await database.$transaction(async (tx) => {
          await tx.teacher.delete({ where: { id } });
          await tx.user.delete({ where: { id: existing.userId } });
        });
      } catch (error) {
        if (isPrismaForeignKeyError(error)) {
          throw new TeacherDeleteBlockedError();
        }
        throw error;
      }
    },
  };
}
