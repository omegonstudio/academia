import type {
  CreateAdministrativeRequest,
  FinanceCurrency,
  Administrative,
  UpdateAdministrativeRequest,
} from '@academia/shared';
import {
  parseOptionalSalaryMinor,
  salaryMinorToDto,
  splitDisplayName,
} from '@academia/shared';
import {
  provisionAdministrative,
  RoleConflictError,
  type AdministrativeProvisionStore,
} from '../identity/provision-administrative.js';

export class AdministrativeNotFoundError extends Error {
  constructor(message = 'Administrative not found.') {
    super(message);
    this.name = 'AdministrativeNotFoundError';
  }
}

export class AdministrativeValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AdministrativeValidationError';
  }
}

/** Hard delete is only allowed after soft-deactivate. */
export class AdministrativeStillActiveError extends Error {
  constructor(
    message = 'Desactivá el administrativo antes de borrar el perfil.',
  ) {
    super(message);
    this.name = 'AdministrativeStillActiveError';
  }
}

/** Profile/user cannot be removed because of linked operational records. */
export class AdministrativeDeleteBlockedError extends Error {
  constructor(
    message = 'No se puede borrar: el usuario tiene registros vinculados.',
  ) {
    super(message);
    this.name = 'AdministrativeDeleteBlockedError';
  }
}

export { RoleConflictError };

export interface AdministrativeRecord {
  id: string;
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  salaryAmountMinor: bigint | null;
  salaryCurrency: FinanceCurrency | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdministrativeStore {
  list(): Promise<AdministrativeRecord[]>;
  findById(id: string): Promise<AdministrativeRecord | null>;
  ensureForUser(input: {
    userId: string;
    email: string;
    firstName: string;
    lastName: string;
    salaryAmountMinor: bigint | null;
    salaryCurrency: FinanceCurrency | null;
    isActive: boolean;
  }): Promise<AdministrativeRecord>;
  update(
    id: string,
    patch: {
      firstName?: string;
      lastName?: string;
      isActive?: boolean;
      salaryAmountMinor?: bigint | null;
      salaryCurrency?: FinanceCurrency | null;
    },
  ): Promise<AdministrativeRecord>;
  /** Soft-deactivate profile + linked User (parity with Student/Teacher). */
  softDelete(id: string): Promise<AdministrativeRecord>;
  /**
   * Permanently remove profile + User. Caller must ensure the row is inactive.
   * Throws AdministrativeDeleteBlockedError when FK constraints block removal.
   */
  hardDelete(id: string): Promise<void>;
}

export function toAdministrativeDto(
  record: AdministrativeRecord,
): Administrative {
  return {
    id: record.id,
    userId: record.userId,
    email: record.email,
    firstName: record.firstName,
    lastName: record.lastName,
    salaryAmountMinor: salaryMinorToDto(record.salaryAmountMinor),
    salaryCurrency: record.salaryCurrency,
    isActive: record.isActive,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function resolveNames(input: CreateAdministrativeRequest): {
  firstName: string;
  lastName: string;
  displayName: string;
} {
  if (input.firstName && input.lastName) {
    return {
      firstName: input.firstName,
      lastName: input.lastName,
      displayName: `${input.firstName} ${input.lastName}`.trim(),
    };
  }
  const fromName = splitDisplayName(input.name);
  return {
    firstName: input.firstName ?? fromName.firstName,
    lastName: input.lastName ?? fromName.lastName,
    displayName:
      input.name?.trim() ||
      `${input.firstName ?? fromName.firstName} ${input.lastName ?? fromName.lastName}`.trim(),
  };
}

function resolveSalary(input: {
  salaryAmountMinor?: string | null;
  salaryCurrency?: FinanceCurrency | null;
}): {
  salaryAmountMinor: bigint | null;
  salaryCurrency: FinanceCurrency | null;
} {
  if (input.salaryAmountMinor === undefined) {
    return { salaryAmountMinor: null, salaryCurrency: null };
  }
  if (input.salaryAmountMinor === null) {
    return { salaryAmountMinor: null, salaryCurrency: null };
  }
  return {
    salaryAmountMinor: parseOptionalSalaryMinor(input.salaryAmountMinor),
    salaryCurrency: input.salaryCurrency ?? null,
  };
}

export async function listAdministratives(
  store: AdministrativeStore,
): Promise<Administrative[]> {
  const rows = await store.list();
  return rows.map(toAdministrativeDto);
}

export async function getAdministrative(
  store: AdministrativeStore,
  id: string,
): Promise<Administrative> {
  const row = await store.findById(id);
  if (!row) throw new AdministrativeNotFoundError();
  return toAdministrativeDto(row);
}

export async function provisionAdministrativeWithProfile(
  provisionStore: AdministrativeProvisionStore,
  profileStore: AdministrativeStore,
  input: CreateAdministrativeRequest,
): Promise<{
  outcome: 'created' | 'reasserted';
  administrative: Administrative;
}> {
  const names = resolveNames(input);
  const salary = resolveSalary(input);

  const { outcome, user } = await provisionAdministrative(provisionStore, {
    email: input.email,
    password: input.password,
    name: names.displayName,
  });

  const record = await profileStore.ensureForUser({
    userId: user.id,
    email: user.email,
    firstName: names.firstName,
    lastName: names.lastName,
    salaryAmountMinor: salary.salaryAmountMinor,
    salaryCurrency: salary.salaryCurrency,
    isActive: true,
  });

  return { outcome, administrative: toAdministrativeDto(record) };
}

export async function updateAdministrative(
  store: AdministrativeStore,
  id: string,
  input: UpdateAdministrativeRequest,
): Promise<Administrative> {
  const existing = await store.findById(id);
  if (!existing) throw new AdministrativeNotFoundError();

  const patch: {
    firstName?: string;
    lastName?: string;
    isActive?: boolean;
    salaryAmountMinor?: bigint | null;
    salaryCurrency?: FinanceCurrency | null;
  } = {
    firstName: input.firstName,
    lastName: input.lastName,
    isActive: input.isActive,
  };

  if (input.salaryAmountMinor !== undefined) {
    if (input.salaryAmountMinor === null) {
      patch.salaryAmountMinor = null;
      patch.salaryCurrency = null;
    } else {
      patch.salaryAmountMinor = parseOptionalSalaryMinor(input.salaryAmountMinor);
      patch.salaryCurrency = input.salaryCurrency ?? null;
    }
  }

  const record = await store.update(id, patch);
  return toAdministrativeDto(record);
}

export async function deleteAdministrative(
  store: AdministrativeStore,
  id: string,
): Promise<Administrative> {
  const existing = await store.findById(id);
  if (!existing) throw new AdministrativeNotFoundError();
  const record = await store.softDelete(id);
  return toAdministrativeDto(record);
}

/**
 * Permanent removal of an already-inactive administrative (AMP-04 extension).
 */
export async function purgeAdministrative(
  store: AdministrativeStore,
  id: string,
): Promise<void> {
  const existing = await store.findById(id);
  if (!existing) throw new AdministrativeNotFoundError();
  if (existing.isActive) throw new AdministrativeStillActiveError();
  await store.hardDelete(id);
}
