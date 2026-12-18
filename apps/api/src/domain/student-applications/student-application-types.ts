import type {
  StudentApplicationStatus,
  StudentLevel,
} from '@academia/shared';

export interface StudentApplicationRecord {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  selfReportedLevel: StudentLevel | null;
  goals: string | null;
  status: StudentApplicationStatus;
  assignedLevel: StudentLevel | null;
  assignedTeacherId: string | null;
  studentId: string | null;
  reviewNotes: string | null;
  reviewedByUserId: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface StudentApplicationStore {
  create(input: {
    email: string;
    firstName: string;
    lastName: string;
    selfReportedLevel: StudentLevel | null;
    goals: string | null;
  }): Promise<StudentApplicationRecord>;
  list(filters?: {
    status?: StudentApplicationStatus;
  }): Promise<StudentApplicationRecord[]>;
  findById(id: string): Promise<StudentApplicationRecord | null>;
  findPendingByEmail(email: string): Promise<StudentApplicationRecord | null>;
  markApproved(input: {
    id: string;
    assignedLevel: StudentLevel;
    assignedTeacherId: string | null;
    studentId: string;
    reviewNotes: string | null;
    reviewedByUserId: string;
  }): Promise<StudentApplicationRecord>;
  markRejected(input: {
    id: string;
    reviewNotes: string | null;
    reviewedByUserId: string;
  }): Promise<StudentApplicationRecord>;
}
