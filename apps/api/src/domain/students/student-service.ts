import type {
  AccessScope,
  CreateStudentRequest,
  Student,
  StudentLevel,
  UpdateStudentRequest,
} from '@academia/shared';
import { placeholderPasswordHash } from '../identity/account-invitation-service.js';

export class StudentConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StudentConflictError';
  }
}

export class StudentNotFoundError extends Error {
  constructor(message = 'Student not found.') {
    super(message);
    this.name = 'StudentNotFoundError';
  }
}

export class StudentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StudentValidationError';
  }
}

export class StudentStillActiveError extends Error {
  constructor(
    message = 'Desactivá el estudiante antes de borrarlo definitivamente.',
  ) {
    super(message);
    this.name = 'StudentStillActiveError';
  }
}

export class StudentDeleteBlockedError extends Error {
  constructor(
    message = 'No se puede borrar: el estudiante tiene historial académico o financiero. Dejalo inactivo.',
  ) {
    super(message);
    this.name = 'StudentDeleteBlockedError';
  }
}

export interface StudentRecord {
  id: string;
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  level: StudentLevel;
  isActive: boolean;
  /** Commercial access scope (#66); FULL unless flipped by MEM-05/admin. */
  accessScope: AccessScope;
  createdAt: Date;
  updatedAt: Date;
}

export interface StudentStore {
  list(): Promise<StudentRecord[]>;
  findById(id: string): Promise<StudentRecord | null>;
  findByUserId(userId: string): Promise<StudentRecord | null>;
  findUserByEmail(email: string): Promise<{
    id: string;
    email: string;
    role: string;
    hasStudent: boolean;
  } | null>;
  createWithNewUser(input: {
    email: string;
    passwordHash: string;
    firstName: string;
    lastName: string;
    level: StudentLevel;
    isActive: boolean;
    /** When false, User stays inactive until invite accept (S10-AUTH-02). */
    userIsActive?: boolean;
  }): Promise<StudentRecord>;
  createForExistingUser(input: {
    userId: string;
    firstName: string;
    lastName: string;
    level: StudentLevel;
    isActive: boolean;
  }): Promise<StudentRecord>;
  update(
    id: string,
    patch: {
      firstName?: string;
      lastName?: string;
      level?: StudentLevel;
      isActive?: boolean;
    },
  ): Promise<StudentRecord>;
  /** Persists commercial access scope only; never touches User.isActive (#66). */
  updateAccessScope(id: string, accessScope: AccessScope): Promise<StudentRecord>;
  /** Soft-deactivate student profile and linked User. */
  softDelete(id: string): Promise<StudentRecord>;
  /** Permanent delete; caller must ensure the student is already inactive. */
  hardDelete(id: string): Promise<void>;
}

export function toStudentDto(record: StudentRecord): Student {
  return {
    id: record.id,
    userId: record.userId,
    email: record.email,
    firstName: record.firstName,
    lastName: record.lastName,
    level: record.level,
    isActive: record.isActive,
    accessScope: record.accessScope,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export async function listStudents(store: StudentStore): Promise<Student[]> {
  const rows = await store.list();
  return rows.map(toStudentDto);
}

export async function getStudent(
  store: StudentStore,
  id: string,
): Promise<Student> {
  const row = await store.findById(id);
  if (!row) throw new StudentNotFoundError();
  return toStudentDto(row);
}

export async function createStudent(
  store: StudentStore,
  input: CreateStudentRequest,
  hashPassword: (plain: string) => Promise<string>,
): Promise<Student> {
  const existing = await store.findUserByEmail(input.email);

  if (existing) {
    if (existing.role !== 'STUDENT') {
      throw new StudentConflictError(
        'That email already belongs to a user with another role.',
      );
    }
    if (existing.hasStudent) {
      throw new StudentConflictError(
        'A student profile already exists for that email.',
      );
    }

    const record = await store.createForExistingUser({
      userId: existing.id,
      firstName: input.firstName,
      lastName: input.lastName,
      level: input.level,
      isActive: input.isActive ?? true,
    });
    return toStudentDto(record);
  }

  const profileActive = input.isActive ?? true;

  if (!input.password) {
    // Invite path: placeholder password + inactive login until accept.
    const passwordHash = await placeholderPasswordHash();
    const record = await store.createWithNewUser({
      email: input.email,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      level: input.level,
      isActive: profileActive,
      userIsActive: false,
    });
    return toStudentDto(record);
  }

  const passwordHash = await hashPassword(input.password);
  const record = await store.createWithNewUser({
    email: input.email,
    passwordHash,
    firstName: input.firstName,
    lastName: input.lastName,
    level: input.level,
    isActive: profileActive,
    userIsActive: profileActive,
  });
  return toStudentDto(record);
}

export async function updateStudent(
  store: StudentStore,
  id: string,
  input: UpdateStudentRequest,
): Promise<Student> {
  const existing = await store.findById(id);
  if (!existing) throw new StudentNotFoundError();

  const record = await store.update(id, {
    firstName: input.firstName,
    lastName: input.lastName,
    level: input.level,
    isActive: input.isActive,
  });
  return toStudentDto(record);
}

export async function updateStudentAccessScope(
  store: StudentStore,
  id: string,
  accessScope: AccessScope,
): Promise<Student> {
  const existing = await store.findById(id);
  if (!existing) throw new StudentNotFoundError();
  const record = await store.updateAccessScope(id, accessScope);
  return toStudentDto(record);
}

export async function deleteStudent(
  store: StudentStore,
  id: string,
): Promise<Student> {
  const existing = await store.findById(id);
  if (!existing) throw new StudentNotFoundError();
  const record = await store.softDelete(id);
  return toStudentDto(record);
}

export async function purgeStudent(
  store: StudentStore,
  id: string,
): Promise<void> {
  const existing = await store.findById(id);
  if (!existing) throw new StudentNotFoundError();
  if (existing.isActive) throw new StudentStillActiveError();
  await store.hardDelete(id);
}

/** Whether a STUDENT session may read this profile (own record only). */
export function studentOwnsRecord(
  sessionUserId: string,
  record: StudentRecord | Student,
): boolean {
  return record.userId === sessionUserId;
}
