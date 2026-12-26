import type { Express } from 'express';
import type { AccessScope, PermissionRef, Role, Weekday } from '@academia/shared';
import {
  DEFAULT_ACADEMY_TIMEZONE,
  MATERIAL_DEFAULT_MAX_AUDIO_BYTES,
  MATERIAL_DEFAULT_MAX_IMAGE_BYTES,
  MATERIAL_DEFAULT_MAX_PDF_BYTES,
} from '@academia/shared';
import type { PermissionGrantStore } from '../domain/authorization/has-permission.js';
import type { AdministrativePermissionStore } from '../domain/authorization/manage-administrative-permissions.js';
import type {
  PermissionChangeAuditEntry,
  PermissionChangeAuditStore,
} from '../domain/authorization/permission-change-audit.js';
import { createInMemoryStudentStore } from '../domain/students/in-memory-student-store.js';
import type { InMemoryStudentStore } from '../domain/students/in-memory-student-store.js';
import { createInMemoryAdministrativeStore } from '../domain/administratives/in-memory-administrative-store.js';
import type { InMemoryAdministrativeStore } from '../domain/administratives/in-memory-administrative-store.js';
import { createInMemoryTeacherStore } from '../domain/teachers/in-memory-teacher-store.js';
import type { InMemoryTeacherStore } from '../domain/teachers/in-memory-teacher-store.js';
import { createInMemoryPrivateClassStore } from '../domain/private-classes/in-memory-private-class-store.js';
import type { InMemoryPrivateClassStore } from '../domain/private-classes/in-memory-private-class-store.js';
import { createInMemoryTeacherAssignmentStore } from '../domain/assignments/in-memory-assignment-store.js';
import type { TeacherAssignmentStore } from '../domain/assignments/assignment-service.js';
import { createInMemoryTeacherRelatedStudentsStore } from '../domain/teachers/in-memory-teacher-related-students-store.js';
import type { InMemoryTeacherRelatedStudentsStore } from '../domain/teachers/in-memory-teacher-related-students-store.js';
import { createInMemoryCourseStore } from '../domain/courses/in-memory-course-store.js';
import type { InMemoryCourseStore } from '../domain/courses/in-memory-course-store.js';
import { createInMemoryGroupStore } from '../domain/groups/in-memory-group-store.js';
import type { InMemoryGroupStore } from '../domain/groups/in-memory-group-store.js';
import { createInMemoryEnrollmentStore } from '../domain/enrollments/in-memory-enrollment-store.js';
import type { InMemoryEnrollmentStore } from '../domain/enrollments/in-memory-enrollment-store.js';
import { createInMemoryScheduleOptionStore } from '../domain/schedules/in-memory-schedule-option-store.js';
import type { InMemoryScheduleOptionStore } from '../domain/schedules/in-memory-schedule-option-store.js';
import { createInMemoryClassSessionStore } from '../domain/classes/in-memory-class-session-store.js';
import type { InMemoryClassSessionStore } from '../domain/classes/in-memory-class-session-store.js';
import type { GoogleMeetService } from '../domain/classes/google-meet-service.js';
import type { ZoomMeetingService } from '../domain/classes/zoom-meeting-service.js';
import { createInMemoryAttendanceStore } from '../domain/attendance/in-memory-attendance-store.js';
import type { InMemoryAttendanceStore } from '../domain/attendance/in-memory-attendance-store.js';
import { createInMemoryClassNoteStore } from '../domain/class-notes/in-memory-class-note-store.js';
import type { InMemoryClassNoteStore } from '../domain/class-notes/in-memory-class-note-store.js';
import { createInMemoryMaterialStore } from '../domain/materials/in-memory-material-store.js';
import type { InMemoryMaterialStore } from '../domain/materials/in-memory-material-store.js';
import { createInMemoryOnlineCourseStore } from '../domain/online-courses/in-memory-online-course-store.js';
import type { InMemoryOnlineCourseStore } from '../domain/online-courses/in-memory-online-course-store.js';
import { getOrCreateFinanceSettings } from '../domain/finance/finance-settings-service.js';
import { createInMemoryFinanceStore } from '../domain/finance/in-memory-finance-store.js';
import { createInMemoryPaymentSubmissionStore } from '../domain/finance/in-memory-payment-submission-store.js';
import type { InMemoryFinanceStore } from '../domain/finance/in-memory-finance-store.js';
import type { PaymentProviderCredentials } from '../domain/finance/payment-provider.js';
import { createInMemoryMembershipStore } from '../domain/membership/in-memory-membership-store.js';
import {
  activateSubscriptionOnPaymentSucceeded,
  revokeSubscriptionOnPaymentRefunded,
} from '../domain/membership/membership-checkout.js';
import { createInMemoryBlabla2GoOfferStore } from '../domain/blabla2go/in-memory-blabla2go-store.js';
import { createBlabla2GoService } from '../domain/blabla2go/blabla2go-service.js';
import { createMembershipService } from '../domain/membership/membership-service.js';
import { createInMemoryMarketingStore } from '../domain/marketing/in-memory-marketing-store.js';
import { createMarketingService } from '../domain/marketing/marketing-service.js';
import { createInMemoryStudentApplicationStore } from '../domain/student-applications/in-memory-student-application-store.js';
import type { InMemoryStudentApplicationStore } from '../domain/student-applications/in-memory-student-application-store.js';
import { createInMemoryNotificationStore } from '../domain/notifications/in-memory-notification-store.js';
import { createInMemoryEmailTemplateStore } from '../domain/notifications/in-memory-email-template-store.js';
import { createNoopEmailSender } from '../domain/notifications/resend-email-sender.js';
import { createInMemoryObjectStorage } from '../storage/in-memory-object-storage.js';
import type { ObjectStoragePort } from '../storage/object-storage.js';
import { createAccountInvitationService } from '../domain/identity/account-invitation-service.js';
import { createAuthService } from '../domain/identity/auth-service.js';
import { createInMemoryAccountInvitationStore } from '../domain/identity/in-memory-account-invitation-store.js';
import type { InMemoryAccountInvitationStore } from '../domain/identity/in-memory-account-invitation-store.js';
import { createInMemoryPasswordResetStore } from '../domain/identity/in-memory-password-reset-store.js';
import type { InMemoryPasswordResetStore } from '../domain/identity/in-memory-password-reset-store.js';
import { createChangePasswordService } from '../domain/identity/change-password-service.js';
import { createPasswordResetService } from '../domain/identity/password-reset-service.js';
import type {
  ProvisionIdentityRecord,
  RoleProvisionStore,
} from '../domain/identity/provision-role.js';
import { createSessionCodec } from '../domain/identity/session.js';
import { normalizeEmail } from '../domain/identity/user-repository.js';
import { createApp } from '../http/app.js';
import { createLogger } from '../lib/logger.js';
import { hashPassword } from '../lib/password.js';
import {
  createInMemoryUserRepository,
  type InMemoryUserRepository,
} from './in-memory-user-repository.js';

export type { InMemoryUserRepository };

export const TEST_SECRET = 'integration-test-secret-long-enough-32ch';
export const SESSION_COOKIE = 'academia_session';

export interface TestAppOptions {
  databaseReachable?: boolean;
  configurationIssues?: string[];
  docsEnabled?: boolean;
  /** Optional mock for Google Meet / Calendar route tests. */
  googleMeet?: GoogleMeetService;
  /** Optional mock for Zoom Meetings route tests. */
  zoomMeeting?: ZoomMeetingService;
  /** Optional PSP credentials (Mercado Pago / Stripe HTTP tests). */
  paymentCredentials?: PaymentProviderCredentials;
  /** Scheduler secret for lapse-expired (MEM-05b); unset disables cron path. */
  membershipLapseCronSecret?: string;
}

export interface InMemoryRoleProvisionStore extends RoleProvisionStore {
  seed(record: ProvisionIdentityRecord & { passwordHash: string }): void;
  passwordHashes(): Map<string, string>;
}

export interface InMemoryAdministrativePermissionStore
  extends AdministrativePermissionStore {
  clear(): void;
  /**
   * Lookup used by requirePermission. ADMINISTRATIVE grants use `grant()`;
   * other roles can receive temporary grants via `grantRole()` in tests.
   */
  asPermissionGrantStore(): PermissionGrantStore;
  grantRole(
    role: Role,
    module: PermissionRef['module'],
    action: PermissionRef['action'],
  ): void;
}

export interface InMemoryPermissionChangeAuditStore
  extends PermissionChangeAuditStore {
  entries(): readonly PermissionChangeAuditEntry[];
  clear(): void;
}

export interface TestApp {
  app: Express;
  users: InMemoryUserRepository;
  passwordResetTokens: InMemoryPasswordResetStore;
  accountInvitationTokens: InMemoryAccountInvitationStore;
  directors: InMemoryRoleProvisionStore;
  administratives: InMemoryRoleProvisionStore;
  administrativeProfiles: InMemoryAdministrativeStore;
  teachers: InMemoryRoleProvisionStore;
  students: InMemoryRoleProvisionStore;
  studentRegistry: InMemoryStudentStore;
  teacherRegistry: InMemoryTeacherStore;
  privateClasses: InMemoryPrivateClassStore;
  studentApplications: InMemoryStudentApplicationStore;
  relatedStudents: InMemoryTeacherRelatedStudentsStore;
  assignments: TeacherAssignmentStore;
  courses: InMemoryCourseStore;
  groups: InMemoryGroupStore;
  enrollments: InMemoryEnrollmentStore;
  scheduleOptions: InMemoryScheduleOptionStore;
  classSessions: InMemoryClassSessionStore;
  attendances: InMemoryAttendanceStore;
  classNotes: InMemoryClassNoteStore;
  materials: InMemoryMaterialStore;
  onlineCourses: InMemoryOnlineCourseStore;
  finance: InMemoryFinanceStore;
  membershipPlans: ReturnType<typeof createInMemoryMembershipStore>;
  blabla2goOffer: ReturnType<typeof createInMemoryBlabla2GoOfferStore>;
  marketingStore: ReturnType<typeof createInMemoryMarketingStore>;
  marketingEmail: {
    sent: Array<{ to: string; subject: string; text: string }>;
    send(input: {
      to: string;
      subject: string;
      text: string;
    }): Promise<{ sent: true }>;
  };
  paymentSubmissions: ReturnType<typeof createInMemoryPaymentSubmissionStore>;
  storage: ObjectStoragePort & {
    objects: Map<string, { body: Buffer; contentType: string }>;
    put(key: string, body: Buffer, contentType: string): void;
  };
  administrativePermissions: InMemoryAdministrativePermissionStore;
  permissionChangeAudits: InMemoryPermissionChangeAuditStore;
}

function permissionKey(module: string, action: string): string {
  return `${module}:${action}`;
}

function createInMemoryPermissionChangeAuditStore(): InMemoryPermissionChangeAuditStore {
  const entries: PermissionChangeAuditEntry[] = [];

  return {
    entries() {
      return entries;
    },
    clear() {
      entries.length = 0;
    },
    async append(entry) {
      entries.push({ ...entry });
    },
  };
}

function createInMemoryAdministrativePermissionStore(): InMemoryAdministrativePermissionStore {
  const grants = new Set<string>();
  const roleGrants = new Map<Role, Set<string>>();

  return {
    clear() {
      grants.clear();
      roleGrants.clear();
    },

    asPermissionGrantStore() {
      return {
        async roleOwns(role, module, action) {
          const key = permissionKey(module, action);
          if (role === 'ADMINISTRATIVE' && grants.has(key)) {
            return true;
          }
          return roleGrants.get(role)?.has(key) ?? false;
        },
      };
    },

    grantRole(role, module, action) {
      let set = roleGrants.get(role);
      if (!set) {
        set = new Set();
        roleGrants.set(role, set);
      }
      set.add(permissionKey(module, action));
    },

    async listGranted() {
      const permissions: PermissionRef[] = [...grants].map((entry) => {
        const [module, action] = entry.split(':') as [
          PermissionRef['module'],
          PermissionRef['action'],
        ];
        return { module, action };
      });
      return permissions.sort((a, b) =>
        a.module === b.module
          ? a.action.localeCompare(b.action)
          : a.module.localeCompare(b.module),
      );
    },

    async grant(module, action) {
      const key = permissionKey(module, action);
      if (grants.has(key)) {
        return 'exists';
      }
      grants.add(key);
      return 'created';
    },

    async revoke(module, action) {
      const key = permissionKey(module, action);
      if (!grants.has(key)) {
        return 'missing';
      }
      grants.delete(key);
      return 'removed';
    },
  };
}

function createInMemoryRoleProvisionStore(
  users: InMemoryUserRepository,
  role: Role,
): InMemoryRoleProvisionStore {
  const records = new Map<string, ProvisionIdentityRecord>();
  const hashes = new Map<string, string>();
  let seq = 0;

  return {
    seed(record) {
      const email = normalizeEmail(record.email);
      records.set(email, { ...record, email });
      hashes.set(email, record.passwordHash);
      users.seed({
        id: record.id,
        email,
        name: record.name,
        role: record.role,
        isActive: record.isActive,
        passwordHash: record.passwordHash,
      });
    },

    passwordHashes() {
      return hashes;
    },

    async findByEmail(email) {
      return records.get(normalizeEmail(email)) ?? null;
    },

    async create({ email, name, passwordHash }) {
      const normalized = normalizeEmail(email);
      seq += 1;
      const record: ProvisionIdentityRecord = {
        id: `${role.toLowerCase()}-${seq}`,
        email: normalized,
        name,
        role,
        isActive: true,
      };
      records.set(normalized, record);
      hashes.set(normalized, passwordHash);
      users.seed({ ...record, passwordHash });
      return { ...record };
    },

    async reassertActive(id) {
      for (const [email, record] of records) {
        if (record.id !== id) continue;
        const updated = { ...record, role, isActive: true };
        records.set(email, updated);
        const hash = hashes.get(email);
        if (hash) users.seed({ ...updated, passwordHash: hash });
        return { ...updated };
      }
      throw new Error(`${role} ${id} not found`);
    },
  };
}

/**
 * Builds the real Express stack over test doubles, so route tests cover the
 * actual middleware chain (logging, CORS, validation, error handling) rather
 * than a hand-rolled approximation.
 */
export async function buildTestApp({
  databaseReachable = true,
  configurationIssues = [],
  docsEnabled = true,
  googleMeet,
  zoomMeeting,
  paymentCredentials,
  membershipLapseCronSecret,
}: TestAppOptions = {}): Promise<TestApp> {
  const users = createInMemoryUserRepository();
  const directors = createInMemoryRoleProvisionStore(users, 'DIRECTOR');
  const administratives = createInMemoryRoleProvisionStore(users, 'ADMINISTRATIVE');
  const teachers = createInMemoryRoleProvisionStore(users, 'TEACHER');
  const students = createInMemoryRoleProvisionStore(users, 'STUDENT');
  const administrativePermissions = createInMemoryAdministrativePermissionStore();
  const permissionGrants = administrativePermissions.asPermissionGrantStore();
  const permissionChangeAudits = createInMemoryPermissionChangeAuditStore();
  let userSeq = 0;
  const userBridge = {
    findUserByEmail(email: string) {
      const user = users.getByEmailSync(email);
      if (!user) return null;
      return {
        id: user.id,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      };
    },
    findUserById(id: string) {
      const user = users.getByIdSync(id);
      if (!user) return null;
      return {
        id: user.id,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      };
    },
    createUser(input: {
      email: string;
      name: string;
      passwordHash: string;
      role: Role;
      isActive: boolean;
    }) {
      userSeq += 1;
      const created = {
        id: `registry-user-${userSeq}`,
        email: normalizeEmail(input.email),
        name: input.name,
        role: input.role,
        isActive: input.isActive,
        passwordHash: input.passwordHash,
      };
      users.upsert(created);
      return {
        id: created.id,
        email: created.email,
        role: created.role,
        isActive: created.isActive,
      };
    },
    updateUser(
      id: string,
      patch: { name?: string; isActive?: boolean; accessScope?: AccessScope },
    ) {
      users.patch(id, patch);
    },
  };
  const administrativeProfiles = createInMemoryAdministrativeStore({
    updateUser: userBridge.updateUser,
    deleteUser: (id) => users.deleteById(id),
  });
  const studentRegistry = createInMemoryStudentStore({
    ...userBridge,
    deleteUser: (id) => users.deleteById(id),
  });
  const teacherRegistry = createInMemoryTeacherStore({
    ...userBridge,
    deleteUser: (id) => users.deleteById(id),
  });
  const privateClassesStore = createInMemoryPrivateClassStore();
  const assignmentMemory = createInMemoryTeacherAssignmentStore();
  const relatedStudents = createInMemoryTeacherRelatedStudentsStore();
  const assignments: TeacherAssignmentStore = {
    findByStudentId: (studentId) => assignmentMemory.findByStudentId(studentId),
    upsert: (studentId, teacherId) =>
      assignmentMemory.upsert(studentId, teacherId),
    deleteByStudentId: (studentId) =>
      assignmentMemory.deleteByStudentId(studentId),
    async findStudent(id) {
      const row = await studentRegistry.findById(id);
      return row
        ? {
            id: row.id,
            userId: row.userId,
            isActive: row.isActive,
            level: row.level,
          }
        : null;
    },
    async findTeacher(id) {
      const row = await teacherRegistry.findById(id);
      return row
        ? {
            id: row.id,
            userId: row.userId,
            isActive: row.isActive,
            levels: row.levels,
          }
        : null;
    },
  };
  const courses = createInMemoryCourseStore();
  const scheduleOptions = createInMemoryScheduleOptionStore();
  const groups = createInMemoryGroupStore({
    findCourse: async (id) => {
      const row = await courses.findById(id);
      return row ? { id: row.id, isActive: row.isActive } : null;
    },
    findTeacher: async (id) => {
      const row = await teacherRegistry.findById(id);
      return row ? { id: row.id, isActive: row.isActive } : null;
    },
    findScheduleOption: async (id) => {
      const row = await scheduleOptions.findById(id);
      return row ? { id: row.id, isActive: row.isActive } : null;
    },
  });
  const enrollments = createInMemoryEnrollmentStore({
    findGroup: async (id) => {
      const row = await groups.findById(id);
      return row ? { id: row.id, isActive: row.isActive } : null;
    },
    findStudent: async (id) => {
      const row = await studentRegistry.findById(id);
      return row ? { id: row.id, isActive: row.isActive } : null;
    },
  });
  const classSessions = createInMemoryClassSessionStore({
    findGroupContext: async (groupId) => {
      const group = await groups.findById(groupId);
      if (!group) return null;
      const course = await courses.findById(group.courseId);
      if (!course) return null;
      let scheduleOptionActive: boolean | null = null;
      let scheduleDay: Weekday | null = null;
      let scheduleStartTime: string | null = null;
      if (group.scheduleOptionId) {
        const option = await scheduleOptions.findById(group.scheduleOptionId);
        scheduleOptionActive = option ? option.isActive : null;
        scheduleDay = option?.day ?? null;
        scheduleStartTime = option?.startTime ?? null;
      }
      const auxiliaries = await groups.listAuxiliaryTeachers(group.id);
      return {
        id: group.id,
        isActive: group.isActive,
        teacherId: group.teacherId,
        auxiliaryTeacherIds: auxiliaries.map((row) => row.teacherId),
        scheduleOptionId: group.scheduleOptionId,
        serviceType: course.serviceType,
        courseIsActive: course.isActive,
        scheduleOptionActive,
        scheduleDay,
        scheduleStartTime,
      };
    },
    resolveCalendarMeta: async (groupId) => {
      const group = await groups.findById(groupId);
      if (!group) return null;
      const course = await courses.findById(group.courseId);
      if (!course) return null;
      let teacher: {
        id: string;
        firstName: string;
        lastName: string;
      } | null = null;
      if (group.teacherId) {
        const row = await teacherRegistry.findById(group.teacherId);
        if (row) {
          teacher = {
            id: row.id,
            firstName: row.firstName,
            lastName: row.lastName,
          };
        }
      }
      return {
        name: group.name,
        course: {
          id: course.id,
          name: course.name,
          serviceType: course.serviceType,
          courseType: course.courseType,
        },
        teacher,
      };
    },
    hasActiveEnrollment: async (groupId, studentId) => {
      const row = await enrollments.findByGroupAndStudent(groupId, studentId);
      return row?.isActive === true;
    },
  });
  const attendances = createInMemoryAttendanceStore({
    findClassSession: async (id) => {
      const session = await classSessions.findById(id);
      if (!session) return null;
      const group = await groups.findById(session.groupId);
      const auxiliaries = group
        ? await groups.listAuxiliaryTeachers(group.id)
        : [];
      return {
        id: session.id,
        groupId: session.groupId,
        isActive: session.isActive,
        teacherId: group?.teacherId ?? null,
        auxiliaryTeacherIds: auxiliaries.map((row) => row.teacherId),
      };
    },
    findStudent: async (id) => {
      const row = await studentRegistry.findById(id);
      if (!row) return null;
      return {
        id: row.id,
        firstName: row.firstName,
        lastName: row.lastName,
        isActive: row.isActive,
      };
    },
    hasActiveEnrollment: async (groupId, studentId) => {
      const row = await enrollments.findByGroupAndStudent(groupId, studentId);
      return row?.isActive === true;
    },
    resolveHistoryContext: async (classSessionId) => {
      const session = await classSessions.findById(classSessionId);
      if (!session) return null;
      const group = await groups.findById(session.groupId);
      if (!group) return null;
      const course = await courses.findById(group.courseId);
      if (!course) return null;
      return {
        id: session.id,
        startAt: session.startAt,
        endAt: session.endAt,
        group: {
          id: group.id,
          name: group.name,
          course: {
            id: course.id,
            name: course.name,
            serviceType: course.serviceType,
          },
        },
      };
    },
  });
  const classNotes = createInMemoryClassNoteStore({
    findClassSession: async (id) => {
      const session = await classSessions.findById(id);
      if (!session) return null;
      const group = await groups.findById(session.groupId);
      const auxiliaries = group
        ? await groups.listAuxiliaryTeachers(group.id)
        : [];
      return {
        id: session.id,
        groupId: session.groupId,
        isActive: session.isActive,
        teacherId: group?.teacherId ?? null,
        auxiliaryTeacherIds: auxiliaries.map((row) => row.teacherId),
      };
    },
  });
  const materials = createInMemoryMaterialStore();
  const onlineCourses = createInMemoryOnlineCourseStore();
  const finance = createInMemoryFinanceStore();
  const paymentSubmissions = createInMemoryPaymentSubmissionStore();
  const membershipPlans = createInMemoryMembershipStore();
  const membership = createMembershipService(membershipPlans);
  const blabla2goOffer = createInMemoryBlabla2GoOfferStore();
  const blabla2go = createBlabla2GoService(blabla2goOffer);
  const marketingStore = createInMemoryMarketingStore();
  const marketingEmail = createNoopEmailSender();
  // Override noop so campaign send tests can count successful deliveries.
  const marketingEmailSender = {
    sent: marketingEmail.sent,
    async send(input: { to: string; subject: string; text: string }) {
      marketingEmail.sent.push(input);
      return { sent: true as const };
    },
  };
  const marketing = createMarketingService({
    store: marketingStore,
    emailSender: marketingEmailSender,
  });
  const studentApplicationsStore = createInMemoryStudentApplicationStore();
  finance.setMembershipActivator((charge) =>
    activateSubscriptionOnPaymentSucceeded(
      {
        subscriptions: membershipPlans,
        setStudentAccessScope: async (studentId, accessScope) => {
          await studentRegistry.updateAccessScope(studentId, accessScope);
        },
      },
      charge,
    ).then(() => undefined),
  );
  finance.setMembershipRevoker((charge) =>
    revokeSubscriptionOnPaymentRefunded(
      {
        subscriptions: membershipPlans,
        setStudentAccessScope: async (studentId, accessScope) => {
          await studentRegistry.updateAccessScope(studentId, accessScope);
        },
      },
      charge,
    ).then(() => undefined),
  );
  const notificationStore = createInMemoryNotificationStore();
  const emailTemplateStore = createInMemoryEmailTemplateStore();
  const storage = createInMemoryObjectStorage();
  const authService = createAuthService(users);
  const sessionCodec = createSessionCodec(TEST_SECRET, 3600);
  const passwordResetTokens = createInMemoryPasswordResetStore();
  const passwordReset = createPasswordResetService({
    users,
    tokens: passwordResetTokens,
    appPublicUrl: 'http://localhost:3000',
  });
  const accountInvitationTokens = createInMemoryAccountInvitationStore();
  const accountInvitations = createAccountInvitationService({
    users,
    tokens: accountInvitationTokens,
    appPublicUrl: 'http://localhost:3000',
  });
  const changePassword = createChangePasswordService({
    users,
  });

  const materialSizeLimits = {
    maxPdfBytes: MATERIAL_DEFAULT_MAX_PDF_BYTES,
    maxImageBytes: MATERIAL_DEFAULT_MAX_IMAGE_BYTES,
    maxAudioBytes: MATERIAL_DEFAULT_MAX_AUDIO_BYTES,
  };
  const materialUrlTtls = {
    uploadUrlTtlSeconds: 900,
    downloadUrlTtlSeconds: 120,
  };

  const authOptions = {
    authService,
    sessionCodec,
    cookieName: SESSION_COOKIE,
  };

  const app = createApp({
    logger: createLogger({ level: 'silent' }),
    allowedOrigins: [],
    health: {
      environment: 'test',
      isDatabaseReachable: async () => databaseReachable,
      configurationIssues: () => configurationIssues,
      uptimeSeconds: () => 1,
    },
    auth: {
      authService,
      sessionCodec,
      cookie: { name: SESSION_COOKIE, secure: false, ttlSeconds: 3600 },
      passwordReset,
      accountInvitations,
      changePassword,
      users,
      permissionGrants,
      academyTimezone: DEFAULT_ACADEMY_TIMEZONE,
    },
    directors: {
      authenticate: authOptions,
      directors,
      permissionGrants,
    },
    administratives: {
      authenticate: authOptions,
      administratives,
      administrativeProfiles,
      permissionGrants,
    },
    teachers: {
      authenticate: authOptions,
      teachers,
      permissionGrants,
    },
    students: {
      authenticate: authOptions,
      students,
      permissionGrants,
    },
    studentRegistry: {
      authenticate: authOptions,
      students: studentRegistry,
      permissionGrants,
      accountInvitations,
    },
    studentHub: {
      authenticate: authOptions,
      students: studentRegistry,
      materials,
      attendances,
      academy: { businessTimezone: DEFAULT_ACADEMY_TIMEZONE },
      finance,
      paymentSubmissions,
      objectStorage: storage,
      paymentCredentials,
    },
    studentOnlineCourses: {
      authenticate: authOptions,
      onlineCourses,
      students: studentRegistry,
      storage,
      urlTtls: materialUrlTtls,
    },
    teacherHub: {
      authenticate: authOptions,
      teachers: teacherRegistry,
      relatedStudents,
      materials,
      attendances,
      academy: { businessTimezone: DEFAULT_ACADEMY_TIMEZONE },
      getGlobalAcademyPercentage: async () =>
        (await getOrCreateFinanceSettings(finance)).academyPercentage,
    },
    teacherRegistry: {
      authenticate: authOptions,
      teachers: teacherRegistry,
      permissionGrants,
      accountInvitations,
      objectStorage: storage,
      getGlobalAcademyPercentage: async () =>
        (await getOrCreateFinanceSettings(finance)).academyPercentage,
    },
    studentTeacherAssignment: {
      authenticate: authOptions,
      assignments,
      permissionGrants,
    },
    studentTeacherCatalog: {
      authenticate: authOptions,
      students: studentRegistry,
      teachers: teacherRegistry,
      assignments,
      objectStorage: storage,
    },
    privateClasses: {
      authenticate: authOptions,
      privateClasses: privateClassesStore,
      finance,
      permissionGrants,
      objectStorage: storage,
      resolveStudentId: async (userId) => {
        const student = await studentRegistry.findByUserId(userId);
        return student?.id ?? null;
      },
    },
    courses: {
      authenticate: authOptions,
      courses,
      permissionGrants,
    },
    groups: {
      authenticate: authOptions,
      groups,
      enrollments,
      classSessions,
      academy: { businessTimezone: DEFAULT_ACADEMY_TIMEZONE },
      permissionGrants,
      teachers: teacherRegistry,
      finance,
    },
    scheduleOptions: {
      authenticate: authOptions,
      scheduleOptions,
      permissionGrants,
    },
    classSessions: {
      authenticate: authOptions,
      classSessions,
      attendances,
      classNotes,
      teachers: teacherRegistry,
      students: studentRegistry,
      academy: { businessTimezone: DEFAULT_ACADEMY_TIMEZONE },
      permissionGrants,
      finance,
      googleMeet,
      zoomMeeting,
    },
    materials: {
      authenticate: authOptions,
      materials,
      storage,
      teachers: teacherRegistry,
      students: studentRegistry,
      permissionGrants,
      sizeLimits: materialSizeLimits,
      urlTtls: materialUrlTtls,
    },
    publicOnlineCourses: {
      onlineCourses,
    },
    onlineCourses: {
      authenticate: authOptions,
      onlineCourses,
      permissionGrants,
      storage,
      sizeLimits: materialSizeLimits,
      urlTtls: materialUrlTtls,
    },
    finance: {
      authenticate: authOptions,
      finance,
      permissionGrants,
      students: studentRegistry,
      teachers: teacherRegistry,
      paymentCredentials,
      paymentSubmissions,
      objectStorage: storage,
    },
    membership: {
      authenticate: authOptions,
      membership,
      cronSecret: membershipLapseCronSecret,
      lapse: {
        subscriptions: membershipPlans,
        setStudentAccessScope: async (studentId, accessScope) => {
          await studentRegistry.updateAccessScope(studentId, accessScope);
        },
      },
    },
    blabla2go: {
      authenticate: authOptions,
      blabla2go,
    },
    studentMembership: {
      authenticate: authOptions,
      students: studentRegistry,
      membership,
      subscriptions: membershipPlans,
      finance,
      paymentCredentials,
      paymentSubmissions,
      objectStorage: storage,
      appPublicUrl: 'http://localhost:3000',
    },
    administrativePermissions: {
      authenticate: authOptions,
      administrativePermissions,
      permissionGrants,
      permissionChangeAudits,
    },
    notifications: {
      authenticate: authOptions,
      notifications: notificationStore,
    },
    emailTemplates: {
      authenticate: authOptions,
      emailTemplates: emailTemplateStore,
      googleMeet,
      zoomMeeting,
    },
    marketing: {
      authenticate: authOptions,
      marketing,
      marketingStore,
      objectStorage: storage,
    },
    studentApplications: {
      authenticate: authOptions,
      applications: studentApplicationsStore,
      students: studentRegistry,
      assignments,
      permissionGrants,
      accountInvitations,
      emailSender: marketingEmailSender,
    },
    docsEnabled,
  });

  return {
    app,
    users,
    passwordResetTokens,
    accountInvitationTokens,
    directors,
    administratives,
    administrativeProfiles,
    teachers,
    students,
    studentRegistry,
    teacherRegistry,
    privateClasses: privateClassesStore,
    studentApplications: studentApplicationsStore,
    relatedStudents,
    assignments,
    courses,
    groups,
    enrollments,
    scheduleOptions,
    classSessions,
    attendances,
    classNotes,
    materials,
    onlineCourses,
    finance,
    membershipPlans,
    blabla2goOffer,
    marketingStore,
    marketingEmail: marketingEmailSender,
    paymentSubmissions,
    storage,
    administrativePermissions,
    permissionChangeAudits,
  };
}


export async function seedUser(
  users: InMemoryUserRepository,
  overrides: Partial<Parameters<InMemoryUserRepository['seed']>[0]> & {
    password: string;
  },
): Promise<void> {
  const { password, ...rest } = overrides;

  users.seed({
    id: 'user-1',
    email: 'directora@academia.test',
    name: 'Directora',
    role: 'DIRECTOR',
    isActive: true,
    passwordHash: await hashPassword(password),
    ...rest,
  });
}

/** Extracts a Set-Cookie value by name from a supertest response. */
export function cookieFrom(
  header: string | string[] | undefined,
  name: string,
): string | undefined {
  const list = Array.isArray(header) ? header : header ? [header] : [];
  return list.find((entry) => entry.startsWith(`${name}=`));
}
