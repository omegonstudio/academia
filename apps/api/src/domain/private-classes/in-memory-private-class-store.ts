import { randomUUID } from 'node:crypto';
import type {
  CourseServiceType,
  FinanceCurrency,
  TeacherAvailability,
  TeacherLevel,
} from '@academia/shared';
import type {
  BusyInterval,
  PrivateClassBookingRecord,
  PrivateClassOfferStore,
  TeacherAvailabilityWindowRecord,
  TeacherPrivateOfferRecord,
} from './private-class-types.js';

export interface InMemoryPrivateClassCourse {
  id: string;
  name: string;
  serviceType: CourseServiceType;
  amountMinor: bigint;
  currency: FinanceCurrency;
}

export interface InMemoryPrivateClassTeacher {
  id: string;
  firstName: string;
  lastName: string;
  levels: TeacherLevel[];
  availability: TeacherAvailability;
  avatarStorageKey: string | null;
  isActive: boolean;
}

export interface InMemoryPrivateClassStore extends PrivateClassOfferStore {
  seedCourse(course: InMemoryPrivateClassCourse): void;
  seedTeacher(teacher: InMemoryPrivateClassTeacher): void;
  seedBusy(interval: BusyInterval & { teacherId: string }): void;
  clear(): void;
}

export function createInMemoryPrivateClassStore(): InMemoryPrivateClassStore {
  const courses = new Map<string, InMemoryPrivateClassCourse>();
  const teachers = new Map<string, InMemoryPrivateClassTeacher>();
  const offers = new Map<string, TeacherPrivateOfferRecord>();
  const windows = new Map<string, TeacherAvailabilityWindowRecord>();
  const bookings = new Map<string, PrivateClassBookingRecord>();
  const busy: Array<BusyInterval & { teacherId: string }> = [];

  function requirePricedOffer(
    offer: TeacherPrivateOfferRecord,
  ): TeacherPrivateOfferRecord {
    return { ...offer, teacherLevels: [...offer.teacherLevels] };
  }

  return {
    clear() {
      courses.clear();
      teachers.clear();
      offers.clear();
      windows.clear();
      bookings.clear();
      busy.length = 0;
    },

    seedCourse(course) {
      courses.set(course.id, course);
    },

    seedTeacher(teacher) {
      teachers.set(teacher.id, teacher);
    },

    seedBusy(interval) {
      busy.push(interval);
    },

    async listActiveOffers() {
      return [...offers.values()]
        .filter((o) => o.isActive && teachers.get(o.teacherId)?.isActive)
        .map(requirePricedOffer);
    },

    async listOffers() {
      return [...offers.values()].map(requirePricedOffer);
    },

    async findOfferById(id) {
      const offer = offers.get(id);
      return offer ? requirePricedOffer(offer) : null;
    },

    async createOffer(input) {
      const course = courses.get(input.courseId);
      const teacher = teachers.get(input.teacherId);
      if (!course) throw new Error('Course not found.');
      if (!teacher?.isActive) throw new Error('Teacher not found.');
      if (
        course.serviceType !== 'ONE_TO_ONE_60' &&
        course.serviceType !== 'ONE_TO_ONE_90'
      ) {
        throw new Error('Course must be ONE_TO_ONE_60 or ONE_TO_ONE_90.');
      }
      for (const existing of offers.values()) {
        if (
          existing.teacherId === input.teacherId &&
          existing.courseId === input.courseId
        ) {
          throw new Error('duplicate offer');
        }
      }
      const now = new Date();
      const record: TeacherPrivateOfferRecord = {
        id: randomUUID(),
        teacherId: input.teacherId,
        courseId: input.courseId,
        title: input.title,
        description: input.description,
        isActive: input.isActive,
        serviceType: course.serviceType,
        amountMinor: course.amountMinor,
        currency: course.currency,
        teacherFirstName: teacher.firstName,
        teacherLastName: teacher.lastName,
        teacherLevels: [...teacher.levels],
        teacherAvailability: teacher.availability,
        teacherAvatarStorageKey: teacher.avatarStorageKey,
        createdAt: now,
        updatedAt: now,
      };
      offers.set(record.id, record);
      return requirePricedOffer(record);
    },

    async updateOffer(id, patch) {
      const current = offers.get(id);
      if (!current) throw new Error('missing');
      const next: TeacherPrivateOfferRecord = {
        ...current,
        title: patch.title ?? current.title,
        description:
          patch.description !== undefined
            ? patch.description
            : current.description,
        isActive: patch.isActive ?? current.isActive,
        updatedAt: new Date(),
      };
      offers.set(id, next);
      return requirePricedOffer(next);
    },

    async listWindowsForTeacher(teacherId) {
      return [...windows.values()]
        .filter((w) => w.teacherId === teacherId)
        .sort(
          (a, b) =>
            a.dayOfWeek - b.dayOfWeek || a.startMinute - b.startMinute,
        );
    },

    async createWindow(input) {
      const now = new Date();
      const record: TeacherAvailabilityWindowRecord = {
        id: randomUUID(),
        teacherId: input.teacherId,
        dayOfWeek: input.dayOfWeek,
        startMinute: input.startMinute,
        endMinute: input.endMinute,
        timezone: input.timezone,
        isActive: input.isActive,
        createdAt: now,
        updatedAt: now,
      };
      windows.set(record.id, record);
      return { ...record };
    },

    async deleteWindow(id, teacherId) {
      const existing = windows.get(id);
      if (!existing || existing.teacherId !== teacherId) return false;
      windows.delete(id);
      return true;
    },

    async listBusyIntervalsForTeacher({ teacherId, from, to }) {
      return busy
        .filter(
          (b) =>
            b.teacherId === teacherId &&
            b.startAt < to &&
            b.endAt > from,
        )
        .map((b) => ({ startAt: b.startAt, endAt: b.endAt }));
    },

    async findBookingById(id) {
      const row = bookings.get(id);
      return row ? { ...row } : null;
    },

    async findBookingByChargeId(chargeId) {
      for (const row of bookings.values()) {
        if (row.chargeId === chargeId) return { ...row };
      }
      return null;
    },

    async confirmBookingByChargeId(chargeId) {
      let existing: PrivateClassBookingRecord | null = null;
      for (const row of bookings.values()) {
        if (row.chargeId === chargeId) {
          existing = row;
          break;
        }
      }
      if (!existing) return null;
      if (existing.status === 'CONFIRMED') return { ...existing };
      if (existing.status !== 'PENDING_PAYMENT') return { ...existing };
      const next: PrivateClassBookingRecord = {
        ...existing,
        status: 'CONFIRMED',
        updatedAt: new Date(),
      };
      bookings.set(next.id, next);
      return { ...next };
    },

    async createBookingScaffold(input) {
      const now = new Date();
      const classSessionId = randomUUID();
      const chargeId = randomUUID();
      const groupId = randomUUID();
      const booking: PrivateClassBookingRecord = {
        id: randomUUID(),
        studentId: input.studentId,
        offerId: input.offerId,
        teacherId: input.teacherId,
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        status: 'PENDING_PAYMENT',
        groupId,
        classSessionId,
        chargeId,
        createdAt: now,
        updatedAt: now,
      };
      bookings.set(booking.id, booking);
      busy.push({
        teacherId: input.teacherId,
        startAt: input.startsAt,
        endAt: input.endsAt,
      });
      return { booking: { ...booking }, classSessionId, chargeId };
    },
  };
}
