import type { Database } from '../../lib/prisma.js';
import {
  GroupDeleteBlockedError,
  type GroupRecord,
  type GroupStore,
} from './group-service.js';
import { isPrismaForeignKeyError } from '../../lib/prisma-errors.js';

function mapRow(row: {
  id: string;
  courseId: string;
  name: string;
  teacherId: string | null;
  scheduleOptionId: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): GroupRecord {
  return {
    id: row.id,
    courseId: row.courseId,
    name: row.name,
    teacherId: row.teacherId,
    scheduleOptionId: row.scheduleOptionId,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function createGroupStore(database: Database): GroupStore {
  return {
    async list() {
      const rows = await database.group.findMany({
        orderBy: [{ name: 'asc' }],
      });
      return rows.map(mapRow);
    },

    async findById(id) {
      const row = await database.group.findUnique({ where: { id } });
      return row ? mapRow(row) : null;
    },

    async findCourse(courseId) {
      const row = await database.course.findUnique({
        where: { id: courseId },
        select: { id: true, isActive: true },
      });
      return row;
    },

    async findTeacher(teacherId) {
      const row = await database.teacher.findUnique({
        where: { id: teacherId },
        select: { id: true, isActive: true },
      });
      return row;
    },

    async findScheduleOption(scheduleOptionId) {
      const row = await database.scheduleOption.findUnique({
        where: { id: scheduleOptionId },
        select: { id: true, isActive: true },
      });
      return row;
    },

    async create(input) {
      const row = await database.group.create({
        data: {
          courseId: input.courseId,
          name: input.name,
          isActive: input.isActive,
        },
      });
      return mapRow(row);
    },

    async update(id, patch) {
      const data: {
        name?: string;
        isActive?: boolean;
        teacherId?: string | null;
        scheduleOptionId?: string | null;
      } = {};
      if (patch.name !== undefined) data.name = patch.name;
      if (patch.isActive !== undefined) data.isActive = patch.isActive;
      if (patch.teacherId !== undefined) data.teacherId = patch.teacherId;
      if (patch.scheduleOptionId !== undefined) {
        data.scheduleOptionId = patch.scheduleOptionId;
      }

      const row = await database.group.update({ where: { id }, data });
      return mapRow(row);
    },

    async softDelete(id) {
      const row = await database.$transaction(async (tx) => {
        const group = await tx.group.update({
          where: { id },
          data: { isActive: false },
        });
        await tx.enrollment.updateMany({
          where: { groupId: id, isActive: true },
          data: { isActive: false },
        });
        return group;
      });
      return mapRow(row);
    },

    async hardDelete(id) {
      const existing = await database.group.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!existing) return;

      const [charges, allocations] = await Promise.all([
        database.charge.count({ where: { groupId: id } }),
        database.revenueAllocation.count({ where: { groupId: id } }),
      ]);
      if (charges + allocations > 0) {
        throw new GroupDeleteBlockedError();
      }

      try {
        await database.$transaction(async (tx) => {
          const sessions = await tx.classSession.findMany({
            where: { groupId: id },
            select: { id: true },
          });
          const sessionIds = sessions.map((session) => session.id);
          if (sessionIds.length > 0) {
            const sessionCharges = await tx.charge.count({
              where: { classSessionId: { in: sessionIds } },
            });
            if (sessionCharges > 0) {
              throw new GroupDeleteBlockedError();
            }
            await tx.classNote.deleteMany({
              where: { classSessionId: { in: sessionIds } },
            });
            await tx.attendance.deleteMany({
              where: { classSessionId: { in: sessionIds } },
            });
            await tx.material.deleteMany({
              where: { classSessionId: { in: sessionIds } },
            });
            await tx.classSession.deleteMany({
              where: { id: { in: sessionIds } },
            });
          }
          await tx.enrollment.deleteMany({ where: { groupId: id } });
          await tx.group.delete({ where: { id } });
        });
      } catch (error) {
        if (error instanceof GroupDeleteBlockedError) throw error;
        if (isPrismaForeignKeyError(error)) {
          throw new GroupDeleteBlockedError();
        }
        throw error;
      }
    },

    async listAuxiliaryTeachers(groupId) {
      const rows = await database.groupAuxiliaryTeacher.findMany({
        where: { groupId },
        orderBy: [{ createdAt: 'asc' }],
      });
      return rows.map((row) => ({
        groupId: row.groupId,
        teacherId: row.teacherId,
        createdAt: row.createdAt,
      }));
    },

    async addAuxiliaryTeacher(groupId, teacherId) {
      const row = await database.groupAuxiliaryTeacher.create({
        data: { groupId, teacherId },
      });
      return {
        groupId: row.groupId,
        teacherId: row.teacherId,
        createdAt: row.createdAt,
      };
    },

    async removeAuxiliaryTeacher(groupId, teacherId) {
      const result = await database.groupAuxiliaryTeacher.deleteMany({
        where: { groupId, teacherId },
      });
      return result.count > 0;
    },

    async teacherHasGroupAccess(groupId, teacherId) {
      const group = await database.group.findUnique({
        where: { id: groupId },
        select: {
          teacherId: true,
          auxiliaryTeachers: {
            where: { teacherId },
            select: { id: true },
            take: 1,
          },
        },
      });
      if (!group) return false;
      return (
        group.teacherId === teacherId || group.auxiliaryTeachers.length > 0
      );
    },
  };
}
