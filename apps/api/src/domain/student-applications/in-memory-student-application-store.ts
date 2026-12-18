import { randomUUID } from 'node:crypto';
import type { StudentApplicationStatus } from '@academia/shared';
import type {
  StudentApplicationRecord,
  StudentApplicationStore,
} from './student-application-types.js';

export type InMemoryStudentApplicationStore = StudentApplicationStore & {
  clear(): void;
};

export function createInMemoryStudentApplicationStore(): InMemoryStudentApplicationStore {
  const rows = new Map<string, StudentApplicationRecord>();

  return {
    clear() {
      rows.clear();
    },

    async create(input) {
      const now = new Date();
      const record: StudentApplicationRecord = {
        id: randomUUID(),
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        selfReportedLevel: input.selfReportedLevel,
        goals: input.goals,
        status: 'PENDING',
        assignedLevel: null,
        assignedTeacherId: null,
        studentId: null,
        reviewNotes: null,
        reviewedByUserId: null,
        reviewedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      rows.set(record.id, record);
      return record;
    },

    async list(filters) {
      let list = [...rows.values()];
      if (filters?.status) {
        list = list.filter((row) => row.status === filters.status);
      }
      return list.sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
      );
    },

    async findById(id) {
      return rows.get(id) ?? null;
    },

    async findPendingByEmail(email) {
      const normalized = email.trim().toLowerCase();
      for (const row of rows.values()) {
        if (row.email === normalized && row.status === 'PENDING') {
          return row;
        }
      }
      return null;
    },

    async markApproved(input) {
      const current = rows.get(input.id);
      if (!current) throw new Error('Application not found');
      const updated: StudentApplicationRecord = {
        ...current,
        status: 'APPROVED' satisfies StudentApplicationStatus,
        assignedLevel: input.assignedLevel,
        assignedTeacherId: input.assignedTeacherId,
        studentId: input.studentId,
        reviewNotes: input.reviewNotes,
        reviewedByUserId: input.reviewedByUserId,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      };
      rows.set(input.id, updated);
      return updated;
    },

    async markRejected(input) {
      const current = rows.get(input.id);
      if (!current) throw new Error('Application not found');
      const updated: StudentApplicationRecord = {
        ...current,
        status: 'REJECTED' satisfies StudentApplicationStatus,
        reviewNotes: input.reviewNotes,
        reviewedByUserId: input.reviewedByUserId,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      };
      rows.set(input.id, updated);
      return updated;
    },
  };
}
