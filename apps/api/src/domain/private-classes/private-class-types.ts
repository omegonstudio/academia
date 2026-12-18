import type {
  CourseServiceType,
  FinanceCurrency,
  PrivateClassBookingStatus,
  TeacherAvailability,
  TeacherLevel,
} from '@academia/shared';

export interface TeacherPrivateOfferRecord {
  id: string;
  teacherId: string;
  courseId: string;
  title: string;
  description: string | null;
  isActive: boolean;
  serviceType: CourseServiceType;
  amountMinor: bigint;
  currency: FinanceCurrency;
  teacherFirstName: string;
  teacherLastName: string;
  teacherLevels: TeacherLevel[];
  teacherAvailability: TeacherAvailability;
  teacherAvatarStorageKey: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface TeacherAvailabilityWindowRecord {
  id: string;
  teacherId: string;
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
  timezone: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface PrivateClassBookingRecord {
  id: string;
  studentId: string;
  offerId: string;
  teacherId: string;
  startsAt: Date;
  endsAt: Date;
  status: PrivateClassBookingStatus;
  groupId: string | null;
  classSessionId: string | null;
  chargeId: string | null;
  offerTitle?: string;
  amountMinor?: bigint;
  currency?: FinanceCurrency;
  createdAt: Date;
  updatedAt: Date;
}

export interface BusyInterval {
  startAt: Date;
  endAt: Date;
}

export interface PrivateClassOfferStore {
  listActiveOffers(): Promise<TeacherPrivateOfferRecord[]>;
  listOffers(): Promise<TeacherPrivateOfferRecord[]>;
  findOfferById(id: string): Promise<TeacherPrivateOfferRecord | null>;
  createOffer(input: {
    teacherId: string;
    courseId: string;
    title: string;
    description: string | null;
    isActive: boolean;
  }): Promise<TeacherPrivateOfferRecord>;
  updateOffer(
    id: string,
    patch: {
      title?: string;
      description?: string | null;
      isActive?: boolean;
    },
  ): Promise<TeacherPrivateOfferRecord>;
  listWindowsForTeacher(
    teacherId: string,
  ): Promise<TeacherAvailabilityWindowRecord[]>;
  createWindow(input: {
    teacherId: string;
    dayOfWeek: number;
    startMinute: number;
    endMinute: number;
    timezone: string;
    isActive: boolean;
  }): Promise<TeacherAvailabilityWindowRecord>;
  deleteWindow(id: string, teacherId: string): Promise<boolean>;
  listBusyIntervalsForTeacher(input: {
    teacherId: string;
    from: Date;
    to: Date;
  }): Promise<BusyInterval[]>;
  findBookingById(id: string): Promise<PrivateClassBookingRecord | null>;
  findBookingByChargeId(
    chargeId: string,
  ): Promise<PrivateClassBookingRecord | null>;
  confirmBookingByChargeId(
    chargeId: string,
  ): Promise<PrivateClassBookingRecord | null>;
  createBookingScaffold(input: {
    studentId: string;
    offerId: string;
    teacherId: string;
    courseId: string;
    courseName: string;
    startsAt: Date;
    endsAt: Date;
    createdByUserId: string;
  }): Promise<{
    booking: PrivateClassBookingRecord;
    classSessionId: string;
    chargeId: string;
  }>;
}
