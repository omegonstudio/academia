import {
  durationMinutesForServiceType,
  type CreatePrivateClassBookingRequest,
  type CreateTeacherAvailabilityWindowRequest,
  type CreateTeacherPrivateOfferRequest,
  type PrivateClassBooking,
  type PrivateClassSlot,
  type TeacherAvailabilityWindow,
  type TeacherPrivateOffer,
  type UpdateTeacherPrivateOfferRequest,
} from '@academia/shared';
import type { ObjectStoragePort } from '../../storage/object-storage.js';
import { resolveTeacherAvatarUrl } from '../teachers/teacher-avatar-service.js';
import type {
  PrivateClassOfferStore,
  TeacherAvailabilityWindowRecord,
  TeacherPrivateOfferRecord,
  PrivateClassBookingRecord,
} from './private-class-types.js';

export class PrivateClassValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PrivateClassValidationError';
  }
}

export class PrivateClassNotFoundError extends Error {
  constructor(message = 'Resource not found.') {
    super(message);
    this.name = 'PrivateClassNotFoundError';
  }
}

export class PrivateClassConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PrivateClassConflictError';
  }
}

export async function toOfferDto(
  record: TeacherPrivateOfferRecord,
  storage?: ObjectStoragePort | null,
): Promise<TeacherPrivateOffer> {
  return {
    id: record.id,
    teacherId: record.teacherId,
    courseId: record.courseId,
    title: record.title,
    description: record.description,
    isActive: record.isActive,
    serviceType: record.serviceType,
    durationMinutes: durationMinutesForServiceType(record.serviceType),
    amountMinor: Number(record.amountMinor),
    currency: record.currency,
    teacherFirstName: record.teacherFirstName,
    teacherLastName: record.teacherLastName,
    teacherLevels: [...record.teacherLevels],
    teacherAvailability: record.teacherAvailability,
    avatarUrl: await resolveTeacherAvatarUrl(
      storage,
      record.teacherAvatarStorageKey,
    ),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toWindowDto(
  record: TeacherAvailabilityWindowRecord,
): TeacherAvailabilityWindow {
  return {
    id: record.id,
    teacherId: record.teacherId,
    dayOfWeek: record.dayOfWeek,
    startMinute: record.startMinute,
    endMinute: record.endMinute,
    timezone: record.timezone,
    isActive: record.isActive,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toBookingDto(
  record: PrivateClassBookingRecord,
  checkoutUrl?: string | null,
): PrivateClassBooking {
  return {
    id: record.id,
    studentId: record.studentId,
    offerId: record.offerId,
    teacherId: record.teacherId,
    startsAt: record.startsAt.toISOString(),
    endsAt: record.endsAt.toISOString(),
    status: record.status,
    groupId: record.groupId,
    classSessionId: record.classSessionId,
    chargeId: record.chargeId,
    checkoutUrl: checkoutUrl ?? null,
    offerTitle: record.offerTitle,
    amountMinor:
      record.amountMinor !== undefined ? Number(record.amountMinor) : undefined,
    currency: record.currency,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

/** Expand weekly windows into concrete slots, removing busy intervals. */
export function computeAvailableSlots(input: {
  windows: readonly TeacherAvailabilityWindowRecord[];
  durationMinutes: number;
  from: Date;
  to: Date;
  busy: readonly { startAt: Date; endAt: Date }[];
  stepMinutes?: number;
}): PrivateClassSlot[] {
  const step = input.stepMinutes ?? input.durationMinutes;
  const slots: PrivateClassSlot[] = [];
  const fromMs = input.from.getTime();
  const toMs = input.to.getTime();
  if (!(fromMs < toMs) || input.durationMinutes <= 0) return slots;

  const dayMs = 24 * 60 * 60 * 1000;
  const cursorDay = new Date(
    Date.UTC(
      input.from.getUTCFullYear(),
      input.from.getUTCMonth(),
      input.from.getUTCDate(),
    ),
  );

  while (cursorDay.getTime() < toMs) {
    const dayOfWeek = cursorDay.getUTCDay();
    const windows = input.windows.filter(
      (w) => w.isActive && w.dayOfWeek === dayOfWeek,
    );
    for (const window of windows) {
      for (
        let startMin = window.startMinute;
        startMin + input.durationMinutes <= window.endMinute;
        startMin += step
      ) {
        const startsAt = new Date(
          cursorDay.getTime() + startMin * 60 * 1000,
        );
        const endsAt = new Date(
          startsAt.getTime() + input.durationMinutes * 60 * 1000,
        );
        if (startsAt.getTime() < fromMs || endsAt.getTime() > toMs) continue;
        if (startsAt.getTime() < Date.now()) continue;
        const overlaps = input.busy.some(
          (busy) =>
            startsAt.getTime() < busy.endAt.getTime() &&
            endsAt.getTime() > busy.startAt.getTime(),
        );
        if (overlaps) continue;
        slots.push({
          startsAt: startsAt.toISOString(),
          endsAt: endsAt.toISOString(),
        });
      }
    }
    cursorDay.setTime(cursorDay.getTime() + dayMs);
  }

  return slots;
}

export async function listStudentPrivateOffers(
  store: PrivateClassOfferStore,
  storage?: ObjectStoragePort | null,
): Promise<TeacherPrivateOffer[]> {
  const rows = await store.listActiveOffers();
  const oneToOne = rows.filter(
    (row) =>
      row.serviceType === 'ONE_TO_ONE_60' ||
      row.serviceType === 'ONE_TO_ONE_90',
  );
  return Promise.all(oneToOne.map((row) => toOfferDto(row, storage)));
}

export async function listAdminPrivateOffers(
  store: PrivateClassOfferStore,
  storage?: ObjectStoragePort | null,
): Promise<TeacherPrivateOffer[]> {
  const rows = await store.listOffers();
  return Promise.all(rows.map((row) => toOfferDto(row, storage)));
}

export async function createPrivateOffer(
  store: PrivateClassOfferStore,
  input: CreateTeacherPrivateOfferRequest,
  storage?: ObjectStoragePort | null,
): Promise<TeacherPrivateOffer> {
  try {
    const created = await store.createOffer({
      teacherId: input.teacherId,
      courseId: input.courseId,
      title: input.title,
      description: input.description ?? null,
      isActive: input.isActive ?? true,
    });
    if (
      created.serviceType !== 'ONE_TO_ONE_60' &&
      created.serviceType !== 'ONE_TO_ONE_90'
    ) {
      throw new PrivateClassValidationError(
        'Private offers require a ONE_TO_ONE_60 or ONE_TO_ONE_90 course.',
      );
    }
    return toOfferDto(created, storage);
  } catch (error) {
    if (error instanceof PrivateClassValidationError) throw error;
    const message = error instanceof Error ? error.message : String(error);
    if (/unique|duplicate/i.test(message)) {
      throw new PrivateClassConflictError(
        'An offer already exists for that teacher and course.',
      );
    }
    if (/priced|amount|currency|ONE_TO_ONE/i.test(message)) {
      throw new PrivateClassValidationError(message);
    }
    throw error;
  }
}

export async function updatePrivateOffer(
  store: PrivateClassOfferStore,
  id: string,
  input: UpdateTeacherPrivateOfferRequest,
  storage?: ObjectStoragePort | null,
): Promise<TeacherPrivateOffer> {
  const existing = await store.findOfferById(id);
  if (!existing) throw new PrivateClassNotFoundError('Offer not found.');
  const updated = await store.updateOffer(id, {
    title: input.title,
    description: input.description,
    isActive: input.isActive,
  });
  return toOfferDto(updated, storage);
}

export async function listTeacherWindows(
  store: PrivateClassOfferStore,
  teacherId: string,
): Promise<TeacherAvailabilityWindow[]> {
  const rows = await store.listWindowsForTeacher(teacherId);
  return rows.map(toWindowDto);
}

export async function createTeacherWindow(
  store: PrivateClassOfferStore,
  teacherId: string,
  input: CreateTeacherAvailabilityWindowRequest,
): Promise<TeacherAvailabilityWindow> {
  if (input.endMinute <= input.startMinute) {
    throw new PrivateClassValidationError(
      'endMinute must be greater than startMinute.',
    );
  }
  const created = await store.createWindow({
    teacherId,
    dayOfWeek: input.dayOfWeek,
    startMinute: input.startMinute,
    endMinute: input.endMinute,
    timezone: input.timezone ?? 'UTC',
    isActive: input.isActive ?? true,
  });
  return toWindowDto(created);
}

export async function listOfferSlots(
  store: PrivateClassOfferStore,
  offerId: string,
  fromIso: string,
  toIso: string,
): Promise<PrivateClassSlot[]> {
  const offer = await store.findOfferById(offerId);
  if (!offer || !offer.isActive) {
    throw new PrivateClassNotFoundError('Offer not found.');
  }
  const from = new Date(fromIso);
  const to = new Date(toIso);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from >= to) {
    throw new PrivateClassValidationError('Valid from/to range is required.');
  }
  const maxRangeMs = 21 * 24 * 60 * 60 * 1000;
  if (to.getTime() - from.getTime() > maxRangeMs) {
    throw new PrivateClassValidationError(
      'Slot range cannot exceed 21 days.',
    );
  }
  const windows = (await store.listWindowsForTeacher(offer.teacherId)).filter(
    (w) => w.isActive,
  );
  const busy = await store.listBusyIntervalsForTeacher({
    teacherId: offer.teacherId,
    from,
    to,
  });
  return computeAvailableSlots({
    windows,
    durationMinutes: durationMinutesForServiceType(offer.serviceType),
    from,
    to,
    busy,
  });
}

/** Mark booking CONFIRMED when its Charge payment succeeds (idempotent). */
export async function confirmPrivateBookingForCharge(
  store: PrivateClassOfferStore,
  chargeId: string,
): Promise<PrivateClassBookingRecord | null> {
  return store.confirmBookingByChargeId(chargeId);
}

export async function createPrivateBooking(
  store: PrivateClassOfferStore,
  input: {
    studentId: string;
    createdByUserId: string;
    body: CreatePrivateClassBookingRequest;
  },
): Promise<PrivateClassBookingRecord & { chargeId: string }> {
  const offer = await store.findOfferById(input.body.offerId);
  if (!offer || !offer.isActive) {
    throw new PrivateClassNotFoundError('Offer not found.');
  }
  const startsAt = new Date(input.body.startsAt);
  if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() <= Date.now()) {
    throw new PrivateClassValidationError('startsAt must be a future datetime.');
  }
  const duration = durationMinutesForServiceType(offer.serviceType);
  const endsAt = new Date(startsAt.getTime() + duration * 60 * 1000);

  const slots = await listOfferSlots(
    store,
    offer.id,
    new Date(startsAt.getTime() - 60_000).toISOString(),
    new Date(endsAt.getTime() + 60_000).toISOString(),
  );
  const match = slots.some(
    (slot) => new Date(slot.startsAt).getTime() === startsAt.getTime(),
  );
  if (!match) {
    throw new PrivateClassConflictError(
      'That slot is no longer available for this teacher.',
    );
  }

  const result = await store.createBookingScaffold({
    studentId: input.studentId,
    offerId: offer.id,
    teacherId: offer.teacherId,
    courseId: offer.courseId,
    courseName: offer.title,
    startsAt,
    endsAt,
    createdByUserId: input.createdByUserId,
  });

  return {
    ...result.booking,
    chargeId: result.chargeId,
    offerTitle: offer.title,
    amountMinor: offer.amountMinor,
    currency: offer.currency,
  };
}
