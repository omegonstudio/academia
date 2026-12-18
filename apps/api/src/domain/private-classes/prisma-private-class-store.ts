import { randomUUID } from 'node:crypto';
import type { CourseServiceType, FinanceCurrency, TeacherLevel } from '@academia/shared';
import { sortTeacherLevels } from '@academia/shared';
import type { Database } from '../../lib/prisma.js';
import type {
  PrivateClassOfferStore,
  TeacherPrivateOfferRecord,
} from './private-class-types.js';

function mapOffer(row: {
  id: string;
  teacherId: string;
  courseId: string;
  title: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  course: {
    serviceType: string;
    amountMinor: bigint | null;
    currency: FinanceCurrency | null;
    name: string;
  };
  teacher: {
    firstName: string;
    lastName: string;
    availability: string;
    avatarStorageKey: string | null;
    cefrLevels: { level: string }[];
  };
}): TeacherPrivateOfferRecord {
  if (row.course.amountMinor === null || row.course.currency === null) {
    throw new Error('Course must be priced (amountMinor + currency).');
  }
  return {
    id: row.id,
    teacherId: row.teacherId,
    courseId: row.courseId,
    title: row.title,
    description: row.description,
    isActive: row.isActive,
    serviceType: row.course.serviceType as CourseServiceType,
    amountMinor: row.course.amountMinor,
    currency: row.course.currency,
    teacherFirstName: row.teacher.firstName,
    teacherLastName: row.teacher.lastName,
    teacherLevels: sortTeacherLevels(
      row.teacher.cefrLevels.map((l) => l.level as TeacherLevel),
    ),
    teacherAvailability: row.teacher.availability as TeacherPrivateOfferRecord['teacherAvailability'],
    teacherAvatarStorageKey: row.teacher.avatarStorageKey,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

const offerInclude = {
  course: {
    select: {
      serviceType: true,
      amountMinor: true,
      currency: true,
      name: true,
    },
  },
  teacher: {
    select: {
      firstName: true,
      lastName: true,
      availability: true,
      avatarStorageKey: true,
      cefrLevels: { select: { level: true } },
    },
  },
} as const;

export function createPrismaPrivateClassStore(
  database: Database,
): PrivateClassOfferStore {
  return {
    async listActiveOffers() {
      const rows = await database.teacherPrivateOffer.findMany({
        where: { isActive: true, teacher: { isActive: true } },
        include: offerInclude,
        orderBy: [{ title: 'asc' }],
      });
      return rows
        .filter(
          (row) =>
            row.course.amountMinor !== null && row.course.currency !== null,
        )
        .map(mapOffer);
    },

    async listOffers() {
      const rows = await database.teacherPrivateOffer.findMany({
        include: offerInclude,
        orderBy: [{ title: 'asc' }],
      });
      return rows
        .filter(
          (row) =>
            row.course.amountMinor !== null && row.course.currency !== null,
        )
        .map(mapOffer);
    },

    async findOfferById(id) {
      const row = await database.teacherPrivateOffer.findUnique({
        where: { id },
        include: offerInclude,
      });
      if (!row || row.course.amountMinor === null || row.course.currency === null) {
        return null;
      }
      return mapOffer(row);
    },

    async createOffer(input) {
      const course = await database.course.findUnique({
        where: { id: input.courseId },
      });
      if (!course) throw new Error('Course not found.');
      if (
        course.serviceType !== 'ONE_TO_ONE_60' &&
        course.serviceType !== 'ONE_TO_ONE_90'
      ) {
        throw new Error('Course must be ONE_TO_ONE_60 or ONE_TO_ONE_90.');
      }
      if (course.amountMinor === null || course.currency === null) {
        throw new Error('Course must be priced (amountMinor + currency).');
      }
      const teacher = await database.teacher.findUnique({
        where: { id: input.teacherId },
      });
      if (!teacher || !teacher.isActive) throw new Error('Teacher not found.');

      const created = await database.teacherPrivateOffer.create({
        data: {
          teacherId: input.teacherId,
          courseId: input.courseId,
          title: input.title,
          description: input.description,
          isActive: input.isActive,
        },
        include: offerInclude,
      });
      return mapOffer(created);
    },

    async updateOffer(id, patch) {
      const updated = await database.teacherPrivateOffer.update({
        where: { id },
        data: {
          title: patch.title,
          description: patch.description,
          isActive: patch.isActive,
        },
        include: offerInclude,
      });
      return mapOffer(updated);
    },

    async listWindowsForTeacher(teacherId) {
      const rows = await database.teacherAvailabilityWindow.findMany({
        where: { teacherId },
        orderBy: [{ dayOfWeek: 'asc' }, { startMinute: 'asc' }],
      });
      return rows.map((row) => ({
        id: row.id,
        teacherId: row.teacherId,
        dayOfWeek: row.dayOfWeek,
        startMinute: row.startMinute,
        endMinute: row.endMinute,
        timezone: row.timezone,
        isActive: row.isActive,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }));
    },

    async createWindow(input) {
      const row = await database.teacherAvailabilityWindow.create({
        data: {
          teacherId: input.teacherId,
          dayOfWeek: input.dayOfWeek,
          startMinute: input.startMinute,
          endMinute: input.endMinute,
          timezone: input.timezone,
          isActive: input.isActive,
        },
      });
      return {
        id: row.id,
        teacherId: row.teacherId,
        dayOfWeek: row.dayOfWeek,
        startMinute: row.startMinute,
        endMinute: row.endMinute,
        timezone: row.timezone,
        isActive: row.isActive,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      };
    },

    async deleteWindow(id, teacherId) {
      const existing = await database.teacherAvailabilityWindow.findFirst({
        where: { id, teacherId },
      });
      if (!existing) return false;
      await database.teacherAvailabilityWindow.delete({ where: { id } });
      return true;
    },

    async listBusyIntervalsForTeacher({ teacherId, from, to }) {
      const sessions = await database.classSession.findMany({
        where: {
          isActive: true,
          startAt: { lt: to },
          endAt: { gt: from },
          group: { teacherId },
        },
        select: { startAt: true, endAt: true },
      });
      return sessions.map((s) => ({ startAt: s.startAt, endAt: s.endAt }));
    },

    async findBookingById(id) {
      const row = await database.privateClassBooking.findUnique({
        where: { id },
        include: {
          offer: { select: { title: true } },
          charge: { select: { amountMinor: true, currency: true } },
        },
      });
      if (!row) return null;
      return mapBooking(row);
    },

    async findBookingByChargeId(chargeId) {
      const row = await database.privateClassBooking.findFirst({
        where: { chargeId },
        include: {
          offer: { select: { title: true } },
          charge: { select: { amountMinor: true, currency: true } },
        },
      });
      if (!row) return null;
      return mapBooking(row);
    },

    async confirmBookingByChargeId(chargeId) {
      const existing = await database.privateClassBooking.findFirst({
        where: { chargeId },
        include: {
          offer: { select: { title: true } },
          charge: { select: { amountMinor: true, currency: true } },
        },
      });
      if (!existing) return null;
      if (existing.status === 'CONFIRMED') return mapBooking(existing);
      if (existing.status !== 'PENDING_PAYMENT') return mapBooking(existing);
      const row = await database.privateClassBooking.update({
        where: { id: existing.id },
        data: { status: 'CONFIRMED' },
        include: {
          offer: { select: { title: true } },
          charge: { select: { amountMinor: true, currency: true } },
        },
      });
      return mapBooking(row);
    },

    async createBookingScaffold(input) {
      const result = await database.$transaction(async (tx) => {
        let group = await tx.group.findFirst({
          where: {
            courseId: input.courseId,
            teacherId: input.teacherId,
            isActive: true,
            name: { startsWith: 'Privado ·' },
          },
        });
        if (!group) {
          group = await tx.group.create({
            data: {
              courseId: input.courseId,
              teacherId: input.teacherId,
              name: `Privado · ${input.courseName}`.slice(0, 120),
              isActive: true,
            },
          });
        }

        const enrollment = await tx.enrollment.findFirst({
          where: {
            groupId: group.id,
            studentId: input.studentId,
            isActive: true,
          },
        });
        if (!enrollment) {
          await tx.enrollment.create({
            data: {
              groupId: group.id,
              studentId: input.studentId,
              isActive: true,
            },
          });
        }

        const session = await tx.classSession.create({
          data: {
            groupId: group.id,
            startAt: input.startsAt,
            endAt: input.endsAt,
            isActive: true,
          },
        });

        const course = await tx.course.findUniqueOrThrow({
          where: { id: input.courseId },
        });
        if (course.amountMinor === null || course.currency === null) {
          throw new Error('Course must be priced.');
        }

        const charge = await tx.charge.create({
          data: {
            studentId: input.studentId,
            amountMinor: course.amountMinor,
            currency: course.currency,
            courseId: input.courseId,
            groupId: group.id,
            classSessionId: session.id,
            description: `Clase privada: ${input.courseName}`.slice(0, 500),
            createdByUserId: input.createdByUserId,
            status: 'OPEN',
          },
        });

        const booking = await tx.privateClassBooking.create({
          data: {
            id: randomUUID(),
            studentId: input.studentId,
            offerId: input.offerId,
            teacherId: input.teacherId,
            startsAt: input.startsAt,
            endsAt: input.endsAt,
            status: 'PENDING_PAYMENT',
            groupId: group.id,
            classSessionId: session.id,
            chargeId: charge.id,
          },
        });

        return { booking, classSessionId: session.id, chargeId: charge.id };
      });

      return {
        booking: {
          id: result.booking.id,
          studentId: result.booking.studentId,
          offerId: result.booking.offerId,
          teacherId: result.booking.teacherId,
          startsAt: result.booking.startsAt,
          endsAt: result.booking.endsAt,
          status: 'PENDING_PAYMENT',
          groupId: result.booking.groupId,
          classSessionId: result.booking.classSessionId,
          chargeId: result.booking.chargeId,
          createdAt: result.booking.createdAt,
          updatedAt: result.booking.updatedAt,
        },
        classSessionId: result.classSessionId,
        chargeId: result.chargeId,
      };
    },
  };
}

type PrivateClassBookingRecordStatus =
  import('./private-class-types.js').PrivateClassBookingRecord['status'];

function mapBooking(row: {
  id: string;
  studentId: string;
  offerId: string;
  teacherId: string;
  startsAt: Date;
  endsAt: Date;
  status: string;
  groupId: string | null;
  classSessionId: string | null;
  chargeId: string | null;
  createdAt: Date;
  updatedAt: Date;
  offer: { title: string };
  charge: { amountMinor: bigint; currency: FinanceCurrency } | null;
}): import('./private-class-types.js').PrivateClassBookingRecord {
  return {
    id: row.id,
    studentId: row.studentId,
    offerId: row.offerId,
    teacherId: row.teacherId,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    status: row.status as PrivateClassBookingRecordStatus,
    groupId: row.groupId,
    classSessionId: row.classSessionId,
    chargeId: row.chargeId,
    offerTitle: row.offer.title,
    amountMinor: row.charge?.amountMinor,
    currency: row.charge?.currency ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
