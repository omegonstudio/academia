import type {
  AcademyPercentage,
  CreateTeacherRequest,
  FrozenAcademyPercentage,
  Teacher,
  TeacherAvailability,
  TeacherLevel,
  UpdateTeacherRequest,
} from '@academia/shared';
import {
  isFrozenAcademyPercentage,
  resolveEffectiveAcademyPercentage,
  sortTeacherLevels,
  teacherPercentageFromAcademy,
} from '@academia/shared';
import { placeholderPasswordHash } from '../identity/account-invitation-service.js';

export class TeacherConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TeacherConflictError';
  }
}

export class TeacherNotFoundError extends Error {
  constructor(message = 'Teacher not found.') {
    super(message);
    this.name = 'TeacherNotFoundError';
  }
}

export class TeacherStillActiveError extends Error {
  constructor(
    message = 'Desactivá el profesor antes de borrarlo definitivamente.',
  ) {
    super(message);
    this.name = 'TeacherStillActiveError';
  }
}

export class TeacherDeleteBlockedError extends Error {
  constructor(
    message = 'No se puede borrar: el profesor tiene grupos, asignaciones o liquidaciones. Dejalo inactivo.',
  ) {
    super(message);
    this.name = 'TeacherDeleteBlockedError';
  }
}

export class TeacherValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TeacherValidationError';
  }
}

export interface TeacherRecord {
  id: string;
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  levels: TeacherLevel[];
  availability: TeacherAvailability;
  academyPercentageOverride: FrozenAcademyPercentage | null;
  avatarStorageKey: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TeacherStore {
  list(): Promise<TeacherRecord[]>;
  findById(id: string): Promise<TeacherRecord | null>;
  findByUserId(userId: string): Promise<TeacherRecord | null>;
  findUserByEmail(email: string): Promise<{
    id: string;
    email: string;
    role: string;
    hasTeacher: boolean;
  } | null>;
  createWithNewUser(input: {
    email: string;
    passwordHash: string;
    firstName: string;
    lastName: string;
    levels: TeacherLevel[];
    availability: TeacherAvailability;
    academyPercentageOverride?: FrozenAcademyPercentage | null;
    isActive: boolean;
    /** When false, User stays inactive until invite accept (S10-AUTH-02). */
    userIsActive?: boolean;
  }): Promise<TeacherRecord>;
  createForExistingUser(input: {
    userId: string;
    firstName: string;
    lastName: string;
    levels: TeacherLevel[];
    availability: TeacherAvailability;
    academyPercentageOverride?: FrozenAcademyPercentage | null;
    isActive: boolean;
  }): Promise<TeacherRecord>;
  update(
    id: string,
    patch: {
      firstName?: string;
      lastName?: string;
      levels?: TeacherLevel[];
      availability?: TeacherAvailability;
      academyPercentageOverride?: FrozenAcademyPercentage | null;
      isActive?: boolean;
      avatarStorageKey?: string | null;
    },
  ): Promise<TeacherRecord>;
  /** Soft-deactivate teacher profile and linked User. */
  softDelete(id: string): Promise<TeacherRecord>;
  /** Permanent delete; caller must ensure the teacher is already inactive. */
  hardDelete(id: string): Promise<void>;
}

export type TeacherDtoOptions = {
  avatarUrl?: string | null;
};

function normalizeOverride(
  value: number | null | undefined,
): FrozenAcademyPercentage | null {
  if (value === undefined || value === null) return null;
  if (!isFrozenAcademyPercentage(value)) {
    throw new TeacherValidationError(
      'academyPercentageOverride must be one of 20, 30, 40, 50, 60, 70, 80, 90 or null.',
    );
  }
  return value;
}

export function toTeacherDto(
  record: TeacherRecord,
  globalAcademyPercentage: AcademyPercentage,
  options: TeacherDtoOptions = {},
): Teacher {
  const effectiveAcademyPercentage = resolveEffectiveAcademyPercentage({
    override: record.academyPercentageOverride,
    global: globalAcademyPercentage,
  });
  return {
    id: record.id,
    userId: record.userId,
    email: record.email,
    firstName: record.firstName,
    lastName: record.lastName,
    levels: sortTeacherLevels(record.levels),
    availability: record.availability,
    isActive: record.isActive,
    avatarUrl: options.avatarUrl ?? null,
    academyPercentageOverride: record.academyPercentageOverride,
    effectiveAcademyPercentage,
    effectiveTeacherPercentage: teacherPercentageFromAcademy(
      effectiveAcademyPercentage,
    ),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export async function listTeachers(
  store: TeacherStore,
  globalAcademyPercentage: AcademyPercentage,
  resolveAvatarUrl?: (
    key: string | null,
  ) => Promise<string | null>,
): Promise<Teacher[]> {
  const rows = await store.list();
  return Promise.all(
    rows.map(async (row) =>
      toTeacherDto(row, globalAcademyPercentage, {
        avatarUrl: resolveAvatarUrl
          ? await resolveAvatarUrl(row.avatarStorageKey)
          : null,
      }),
    ),
  );
}

export async function getTeacher(
  store: TeacherStore,
  id: string,
  globalAcademyPercentage: AcademyPercentage,
  resolveAvatarUrl?: (
    key: string | null,
  ) => Promise<string | null>,
): Promise<Teacher> {
  const row = await store.findById(id);
  if (!row) throw new TeacherNotFoundError();
  return toTeacherDto(row, globalAcademyPercentage, {
    avatarUrl: resolveAvatarUrl
      ? await resolveAvatarUrl(row.avatarStorageKey)
      : null,
  });
}

export async function createTeacher(
  store: TeacherStore,
  input: CreateTeacherRequest,
  hashPassword: (plain: string) => Promise<string>,
  globalAcademyPercentage: AcademyPercentage,
): Promise<Teacher> {
  const override = normalizeOverride(
    input.academyPercentageOverride === undefined
      ? null
      : input.academyPercentageOverride,
  );
  const levels = sortTeacherLevels(input.levels);
  const existing = await store.findUserByEmail(input.email);

  if (existing) {
    if (existing.role !== 'TEACHER') {
      throw new TeacherConflictError(
        'That email already belongs to a user with another role.',
      );
    }
    if (existing.hasTeacher) {
      throw new TeacherConflictError(
        'A teacher profile already exists for that email.',
      );
    }

    const record = await store.createForExistingUser({
      userId: existing.id,
      firstName: input.firstName,
      lastName: input.lastName,
      levels,
      availability: input.availability ?? 'AVAILABLE',
      academyPercentageOverride: override,
      isActive: input.isActive ?? true,
    });
    return toTeacherDto(record, globalAcademyPercentage);
  }

  const profileActive = input.isActive ?? true;

  if (!input.password) {
    const passwordHash = await placeholderPasswordHash();
    const record = await store.createWithNewUser({
      email: input.email,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      levels,
      availability: input.availability ?? 'AVAILABLE',
      academyPercentageOverride: override,
      isActive: profileActive,
      userIsActive: false,
    });
    return toTeacherDto(record, globalAcademyPercentage);
  }

  const passwordHash = await hashPassword(input.password);
  const record = await store.createWithNewUser({
    email: input.email,
    passwordHash,
    firstName: input.firstName,
    lastName: input.lastName,
    levels,
    availability: input.availability ?? 'AVAILABLE',
    academyPercentageOverride: override,
    isActive: profileActive,
    userIsActive: profileActive,
  });
  return toTeacherDto(record, globalAcademyPercentage);
}

export async function updateTeacher(
  store: TeacherStore,
  id: string,
  input: UpdateTeacherRequest,
  globalAcademyPercentage: AcademyPercentage,
): Promise<Teacher> {
  const existing = await store.findById(id);
  if (!existing) throw new TeacherNotFoundError();

  const patch: {
    firstName?: string;
    lastName?: string;
    levels?: TeacherLevel[];
    availability?: TeacherAvailability;
    academyPercentageOverride?: FrozenAcademyPercentage | null;
    isActive?: boolean;
  } = {
    firstName: input.firstName,
    lastName: input.lastName,
    levels: input.levels ? sortTeacherLevels(input.levels) : undefined,
    availability: input.availability,
    isActive: input.isActive,
  };
  if (input.academyPercentageOverride !== undefined) {
    patch.academyPercentageOverride = normalizeOverride(
      input.academyPercentageOverride,
    );
  }

  const record = await store.update(id, patch);
  return toTeacherDto(record, globalAcademyPercentage);
}

export async function deleteTeacher(
  store: TeacherStore,
  id: string,
  globalAcademyPercentage: AcademyPercentage,
): Promise<Teacher> {
  const existing = await store.findById(id);
  if (!existing) throw new TeacherNotFoundError();
  const record = await store.softDelete(id);
  return toTeacherDto(record, globalAcademyPercentage);
}

export async function purgeTeacher(
  store: TeacherStore,
  id: string,
): Promise<void> {
  const existing = await store.findById(id);
  if (!existing) throw new TeacherNotFoundError();
  if (existing.isActive) throw new TeacherStillActiveError();
  await store.hardDelete(id);
}

/** Whether a TEACHER session may read this profile (own record only). */
export function teacherOwnsRecord(
  sessionUserId: string,
  record: TeacherRecord | Teacher,
): boolean {
  return record.userId === sessionUserId;
}
