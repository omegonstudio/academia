import type { StudentApplicationStatus, StudentLevel } from '@academia/shared';
import type { Database } from '../../lib/prisma.js';
import type {
  StudentApplicationRecord,
  StudentApplicationStore,
} from './student-application-types.js';

function mapRow(row: {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  selfReportedLevel: string | null;
  goals: string | null;
  status: StudentApplicationStatus;
  assignedLevel: string | null;
  assignedTeacherId: string | null;
  studentId: string | null;
  reviewNotes: string | null;
  reviewedByUserId: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): StudentApplicationRecord {
  return {
    id: row.id,
    email: row.email,
    firstName: row.firstName,
    lastName: row.lastName,
    selfReportedLevel: (row.selfReportedLevel as StudentLevel | null) ?? null,
    goals: row.goals,
    status: row.status,
    assignedLevel: (row.assignedLevel as StudentLevel | null) ?? null,
    assignedTeacherId: row.assignedTeacherId,
    studentId: row.studentId,
    reviewNotes: row.reviewNotes,
    reviewedByUserId: row.reviewedByUserId,
    reviewedAt: row.reviewedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function createPrismaStudentApplicationStore(
  database: Database,
): StudentApplicationStore {
  return {
    async create(input) {
      const row = await database.studentApplication.create({
        data: {
          email: input.email,
          firstName: input.firstName,
          lastName: input.lastName,
          selfReportedLevel: input.selfReportedLevel,
          goals: input.goals,
        },
      });
      return mapRow(row);
    },

    async list(filters) {
      const rows = await database.studentApplication.findMany({
        where: filters?.status ? { status: filters.status } : undefined,
        orderBy: { createdAt: 'desc' },
      });
      return rows.map(mapRow);
    },

    async findById(id) {
      const row = await database.studentApplication.findUnique({
        where: { id },
      });
      return row ? mapRow(row) : null;
    },

    async findPendingByEmail(email) {
      const row = await database.studentApplication.findFirst({
        where: { email, status: 'PENDING' },
      });
      return row ? mapRow(row) : null;
    },

    async markApproved(input) {
      const row = await database.studentApplication.update({
        where: { id: input.id },
        data: {
          status: 'APPROVED',
          assignedLevel: input.assignedLevel,
          assignedTeacherId: input.assignedTeacherId,
          studentId: input.studentId,
          reviewNotes: input.reviewNotes,
          reviewedByUserId: input.reviewedByUserId,
          reviewedAt: new Date(),
        },
      });
      return mapRow(row);
    },

    async markRejected(input) {
      const row = await database.studentApplication.update({
        where: { id: input.id },
        data: {
          status: 'REJECTED',
          reviewNotes: input.reviewNotes,
          reviewedByUserId: input.reviewedByUserId,
          reviewedAt: new Date(),
        },
      });
      return mapRow(row);
    },
  };
}
