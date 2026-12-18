import type {
  ApproveStudentApplicationRequest,
  CreateStudentApplicationRequest,
  RejectStudentApplicationRequest,
  Student,
  StudentApplication,
  StudentApplicationStatus,
  StudentLevel,
} from '@academia/shared';
import type { AccountInvitationService } from '../identity/account-invitation-service.js';
import type { TeacherAssignmentStore } from '../assignments/assignment-service.js';
import { assignTeacherToStudent } from '../assignments/assignment-service.js';
import type { EmailSender } from '../notifications/notification-types.js';
import type { NotificationPublisher } from '../notifications/notification-types.js';
import type { NotificationAudience } from '../notifications/notification-audience.js';
import {
  createStudent,
  type StudentStore,
} from '../students/student-service.js';
import { hashPassword } from '../../lib/password.js';
import type { StudentApplicationRecord, StudentApplicationStore } from './student-application-types.js';

export class StudentApplicationConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StudentApplicationConflictError';
  }
}

export class StudentApplicationNotFoundError extends Error {
  constructor(message = 'Application not found.') {
    super(message);
    this.name = 'StudentApplicationNotFoundError';
  }
}

export class StudentApplicationValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StudentApplicationValidationError';
  }
}

export function toStudentApplicationDto(
  record: StudentApplicationRecord,
): StudentApplication {
  return {
    id: record.id,
    email: record.email,
    firstName: record.firstName,
    lastName: record.lastName,
    selfReportedLevel: record.selfReportedLevel,
    goals: record.goals,
    status: record.status,
    assignedLevel: record.assignedLevel,
    assignedTeacherId: record.assignedTeacherId,
    studentId: record.studentId,
    reviewNotes: record.reviewNotes,
    reviewedByUserId: record.reviewedByUserId,
    reviewedAt: record.reviewedAt?.toISOString() ?? null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function submitStudentApplication(
  store: StudentApplicationStore,
  students: StudentStore,
  input: CreateStudentApplicationRequest,
  options?: {
    notifications?: NotificationPublisher;
    financeStaff?: () => Promise<NotificationAudience[]>;
  },
): Promise<{ ok: true }> {
  const email = normalizeEmail(input.email);

  const existingUser = await students.findUserByEmail(email);
  if (existingUser) {
    throw new StudentApplicationConflictError(
      'That email is already registered.',
    );
  }

  const pending = await store.findPendingByEmail(email);
  if (pending) {
    throw new StudentApplicationConflictError(
      'An application with that email is already pending review.',
    );
  }

  const record = await store.create({
    email,
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    selfReportedLevel: input.selfReportedLevel ?? null,
    goals: input.goals?.trim() || null,
  });

  const staff = options?.financeStaff ? await options.financeStaff() : [];
  if (options?.notifications && staff.length > 0) {
    const displayName = `${record.firstName} ${record.lastName}`.trim();
    await options.notifications.notifyMany(
      staff.map((member) => ({
        userId: member.userId,
        email: member.email,
        type: 'STUDENT_APPLICATION_RECEIVED' as const,
        title: 'Nueva solicitud de estudiante',
        body: `${displayName} (${record.email}) solicitó unirse. Revisá la bandeja de solicitudes.`,
        payload: { applicationId: record.id },
        templateVars: {
          displayName: member.displayName,
          applicantName: displayName,
          applicantEmail: record.email,
        },
      })),
    );
  }

  return { ok: true };
}

export async function listStudentApplications(
  store: StudentApplicationStore,
  status?: StudentApplicationStatus,
): Promise<StudentApplication[]> {
  const rows = await store.list(status ? { status } : undefined);
  return rows.map(toStudentApplicationDto);
}

export async function getStudentApplication(
  store: StudentApplicationStore,
  id: string,
): Promise<StudentApplication> {
  const row = await store.findById(id);
  if (!row) throw new StudentApplicationNotFoundError();
  return toStudentApplicationDto(row);
}

export async function approveStudentApplication(
  store: StudentApplicationStore,
  students: StudentStore,
  assignments: TeacherAssignmentStore,
  accountInvitations: AccountInvitationService | undefined,
  id: string,
  input: ApproveStudentApplicationRequest,
  reviewerUserId: string,
): Promise<{ application: StudentApplication; student: Student }> {
  const existing = await store.findById(id);
  if (!existing) throw new StudentApplicationNotFoundError();
  if (existing.status !== 'PENDING') {
    throw new StudentApplicationValidationError(
      'Only pending applications can be approved.',
    );
  }

  const level: StudentLevel = input.level;
  const student = await createStudent(
    students,
    {
      email: existing.email,
      firstName: existing.firstName,
      lastName: existing.lastName,
      level,
    },
    hashPassword,
  );

  if (accountInvitations) {
    await accountInvitations.issueInvite({
      userId: student.userId,
      email: student.email,
      displayName: `${student.firstName} ${student.lastName}`.trim(),
      roleLabel: 'estudiante',
    });
  }

  if (input.teacherId) {
    await assignTeacherToStudent(
      assignments,
      student.id,
      { teacherId: input.teacherId },
      { id: reviewerUserId, role: 'DIRECTOR' },
    );
  }

  const record = await store.markApproved({
    id,
    assignedLevel: level,
    assignedTeacherId: input.teacherId ?? null,
    studentId: student.id,
    reviewNotes: input.reviewNotes?.trim() || null,
    reviewedByUserId: reviewerUserId,
  });

  return {
    application: toStudentApplicationDto(record),
    student,
  };
}

export async function rejectStudentApplication(
  store: StudentApplicationStore,
  id: string,
  input: RejectStudentApplicationRequest,
  reviewerUserId: string,
  emailSender?: EmailSender,
): Promise<StudentApplication> {
  const existing = await store.findById(id);
  if (!existing) throw new StudentApplicationNotFoundError();
  if (existing.status !== 'PENDING') {
    throw new StudentApplicationValidationError(
      'Only pending applications can be rejected.',
    );
  }

  const record = await store.markRejected({
    id,
    reviewNotes: input.reviewNotes?.trim() || null,
    reviewedByUserId: reviewerUserId,
  });

  if (emailSender) {
    const displayName = `${record.firstName} ${record.lastName}`.trim();
    await emailSender.send({
      to: record.email,
      subject: 'Solicitud de inscripción — spanish2go',
      text:
        `Hola ${displayName},\n\n` +
        'Gracias por tu interés en spanish2go. En este momento no pudimos ' +
        'aprobar tu solicitud. Si creés que es un error, escribinos al equipo.\n\n' +
        'Equipo spanish2go',
    });
  }

  return toStudentApplicationDto(record);
}
