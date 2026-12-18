import type { AcademyPercentage } from '@academia/shared';
import {
  DEFAULT_ACADEMY_PERCENTAGE,
  DEFAULT_CLASS_CANCELLATION_NOTICE_HOURS,
  isAcademyPercentage,
  teacherPercentageFromAcademy,
} from '@academia/shared';
import {
  FinanceNotFoundError,
  FinanceValidationError,
} from './finance-errors.js';
import type { FinanceStore } from './finance-store.js';
import type { AcademyFinanceSettingsRecord } from './finance-types.js';

export interface AcademyFinanceSettingsView {
  id: string;
  academyPercentage: AcademyPercentage;
  classCancellationNoticeHours: number;
  teacherPercentage: number;
  updatedAt: Date;
  updatedByUserId: string | null;
}

function toView(
  record: AcademyFinanceSettingsRecord,
): AcademyFinanceSettingsView {
  return {
    id: record.id,
    academyPercentage: record.academyPercentage,
    classCancellationNoticeHours: record.classCancellationNoticeHours,
    teacherPercentage: teacherPercentageFromAcademy(record.academyPercentage),
    updatedAt: record.updatedAt,
    updatedByUserId: record.updatedByUserId,
  };
}

/**
 * Returns current settings, creating the default row (40 / 48h) if missing.
 */
export async function getOrCreateFinanceSettings(
  store: FinanceStore,
): Promise<AcademyFinanceSettingsView> {
  const existing = await store.getFinanceSettings();
  if (existing) return toView(existing);
  const created = await store.upsertFinanceSettings({
    academyPercentage: DEFAULT_ACADEMY_PERCENTAGE,
    classCancellationNoticeHours: DEFAULT_CLASS_CANCELLATION_NOTICE_HOURS,
    updatedByUserId: null,
  });
  return toView(created);
}

export async function updateFinanceSettings(
  store: FinanceStore,
  input: {
    academyPercentage?: number;
    classCancellationNoticeHours?: number;
    updatedByUserId: string | null;
  },
): Promise<AcademyFinanceSettingsView> {
  const current = await getOrCreateFinanceSettings(store);

  const academyPercentage =
    input.academyPercentage !== undefined
      ? input.academyPercentage
      : current.academyPercentage;
  if (!isAcademyPercentage(academyPercentage)) {
    throw new FinanceValidationError(
      `academyPercentage must be one of 40, 50, 60, 70, 80, 90 (got ${academyPercentage}).`,
    );
  }

  const classCancellationNoticeHours =
    input.classCancellationNoticeHours !== undefined
      ? input.classCancellationNoticeHours
      : current.classCancellationNoticeHours;
  if (
    !Number.isInteger(classCancellationNoticeHours) ||
    classCancellationNoticeHours < 1 ||
    classCancellationNoticeHours > 720
  ) {
    throw new FinanceValidationError(
      'classCancellationNoticeHours must be an integer between 1 and 720.',
    );
  }

  const updated = await store.upsertFinanceSettings({
    academyPercentage,
    classCancellationNoticeHours,
    updatedByUserId: input.updatedByUserId,
  });
  return toView(updated);
}

export async function requireFinanceSettings(
  store: FinanceStore,
): Promise<AcademyFinanceSettingsRecord> {
  const view = await getOrCreateFinanceSettings(store);
  const row = await store.getFinanceSettings();
  if (!row) {
    throw new FinanceNotFoundError('Finance settings missing after upsert.');
  }
  if (row.academyPercentage !== view.academyPercentage) {
    throw new FinanceNotFoundError('Finance settings inconsistent.');
  }
  return row;
}
