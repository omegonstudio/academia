import type { Express } from 'express';
import { isApiDocsEnabled } from './config/docs-enabled.js';
import {
  evaluateConfiguration,
  isObjectStorageConfigured,
  parseEnv,
  type Env,
} from './config/env.js';
import { createAuthService } from './domain/identity/auth-service.js';
import { createAdministrativeStore } from './domain/administratives/administrative-store.js';
import { createAdministrativeProvisionStore } from './domain/identity/provision-administrative.js';
import { createDirectorProvisionStore } from './domain/identity/provision-director.js';
import { createStudentProvisionStore } from './domain/identity/provision-student.js';
import { createTeacherProvisionStore } from './domain/identity/provision-teacher.js';
import { createAdministrativePermissionStore } from './domain/authorization/administrative-permission-store.js';
import { createPermissionChangeAuditStore } from './domain/authorization/permission-change-audit-store.js';
import { createPermissionGrantStore } from './domain/authorization/permission-grant-store.js';
import { createStudentStore } from './domain/students/student-store.js';
import { createTeacherStore } from './domain/teachers/teacher-store.js';
import { createPrismaPrivateClassStore } from './domain/private-classes/prisma-private-class-store.js';
import { createTeacherAssignmentStore } from './domain/assignments/assignment-store.js';
import { createTeacherRelatedStudentsStore } from './domain/teachers/teacher-related-students-store.js';
import { createCourseStore } from './domain/courses/course-store.js';
import { createGroupStore } from './domain/groups/group-store.js';
import { createEnrollmentStore } from './domain/enrollments/enrollment-store.js';
import { createScheduleOptionStore } from './domain/schedules/schedule-option-store.js';
import { getAcademyBusinessConfig } from './domain/academy/academy-config.js';
import { createClassSessionStore } from './domain/classes/class-session-store.js';
import { createAttendanceStore } from './domain/attendance/attendance-store.js';
import { createClassNoteStore } from './domain/class-notes/class-note-store.js';
import { createMaterialStore } from './domain/materials/material-store.js';
import { createOnlineCourseStore } from './domain/online-courses/online-course-store.js';
import { getOrCreateFinanceSettings } from './domain/finance/finance-settings-service.js';
import { createFinanceStore } from './domain/finance/prisma-finance-store.js';
import {
  createPrismaMembershipStore,
  createPrismaMembershipSubscriptionStore,
} from './domain/membership/prisma-membership-store.js';
import { createPrismaBlabla2GoOfferStore } from './domain/blabla2go/prisma-blabla2go-store.js';
import { createBlabla2GoService } from './domain/blabla2go/blabla2go-service.js';
import { createMembershipService } from './domain/membership/membership-service.js';
import { createPrismaPaymentSubmissionStore } from './domain/finance/prisma-payment-submission-store.js';
import { createAccountInvitationService } from './domain/identity/account-invitation-service.js';
import { registerAfterPaymentSucceeded } from './domain/finance/payment-service.js';
import { confirmPrivateBookingForCharge } from './domain/private-classes/private-class-service.js';
import { notifyPaymentSucceeded } from './domain/notifications/notification-hooks.js';
import { createChangePasswordService } from './domain/identity/change-password-service.js';
import { createPasswordResetService } from './domain/identity/password-reset-service.js';
import { createPrismaAccountInvitationStore } from './domain/identity/prisma-account-invitation-store.js';
import { createPrismaPasswordResetStore } from './domain/identity/prisma-password-reset-store.js';
import { createSessionCodec } from './domain/identity/session.js';
import { createUserRepository } from './domain/identity/user-repository.js';
import { createApp } from './http/app.js';
import { parseAllowedOrigins } from './http/middleware/cors.js';
import {
  createPrismaClient,
  isDatabaseReachable,
  type Database,
} from './lib/prisma.js';
import { logger } from './lib/logger.js';
import { createS3CompatibleStorage } from './storage/s3-compatible-storage.js';
import { createInMemoryObjectStorage } from './storage/in-memory-object-storage.js';
import type { ObjectStoragePort } from './storage/object-storage.js';
import {
  createGoogleMeetService,
  parseGoogleMeetCredentials,
} from './domain/classes/google-meet-service.js';
import {
  createZoomMeetingService,
  parseZoomMeetingCredentials,
} from './domain/classes/zoom-meeting-service.js';
import { createNotificationAudience } from './domain/notifications/notification-audience.js';
import { createEmailTemplateStore } from './domain/notifications/email-template-store.js';
import { createNotificationPublisher } from './domain/notifications/notification-publisher.js';
import { createNotificationStore } from './domain/notifications/notification-store.js';
import { createResendEmailSender } from './domain/notifications/resend-email-sender.js';
import { createMarketingService } from './domain/marketing/marketing-service.js';
import { createPrismaMarketingStore } from './domain/marketing/prisma-marketing-store.js';
import { createPrismaStudentApplicationStore } from './domain/student-applications/prisma-student-application-store.js';
import { initSentryIfConfigured } from './lib/sentry.js';
import {
  bootstrapDirector,
  bootstrapSuperAdmin,
} from './seed/bootstrap.js';

export type RuntimeApp = {
  app: Express;
  database: Database;
  env: Env;
  googleMeetConfigured: boolean;
  zoomConfigured: boolean;
};

function createObjectStorage(env: Env): ObjectStoragePort {
  if (!isObjectStorageConfigured(env)) {
    logger.warn(
      'Object storage (S3_*) is not configured; materials uploads use in-memory stubs',
    );
    return createInMemoryObjectStorage();
  }

  return createS3CompatibleStorage({
    endpoint: env.S3_ENDPOINT,
    publicEndpoint:
      env.S3_PUBLIC_ENDPOINT.length > 0 ? env.S3_PUBLIC_ENDPOINT : undefined,
    region: env.S3_REGION,
    bucket: env.S3_BUCKET,
    accessKeyId: env.S3_ACCESS_KEY,
    secretAccessKey: env.S3_SECRET_KEY,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
  });
}

/**
 * Builds the Express app and its dependencies once per process.
 *
 * Shared by Docker (`server.ts` listen) and Vercel Fluid (default export).
 * Runs identity bootstrap when SUPERADMIN_/DIRECTOR_ passwords are set — same
 * behaviour as the Compose entrypoint seed step.
 */
export async function createRuntimeApp(): Promise<RuntimeApp> {
  const env = parseEnv();
  await initSentryIfConfigured({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    logger,
  });

  const issues = evaluateConfiguration(env);
  if (issues.length > 0) {
    if (env.NODE_ENV === 'production') {
      throw new Error(
        `Refusing to start:\n${issues.map((i) => `  - ${i}`).join('\n')}`,
      );
    }
    logger.warn({ issues }, 'Configuration issues detected');
  }

  const database = createPrismaClient(env.DATABASE_URL);

  await bootstrapSuperAdmin(database, {
    email: env.SUPERADMIN_EMAIL,
    password: env.SUPERADMIN_PASSWORD,
  });
  await bootstrapDirector(database, {
    email: env.DIRECTOR_EMAIL,
    password: env.DIRECTOR_PASSWORD,
  });

  const users = createUserRepository(database);
  const authService = createAuthService(users);
  const sessionCodec = createSessionCodec(env.AUTH_SECRET, env.AUTH_SESSION_TTL);
  const appPublicUrl =
    env.APP_PUBLIC_URL ||
    process.env['NEXT_PUBLIC_APP_URL'] ||
    'http://localhost:3000';
  const directors = createDirectorProvisionStore(database);
  const administratives = createAdministrativeProvisionStore(database);
  const administrativeProfiles = createAdministrativeStore(database);
  const teachers = createTeacherProvisionStore(database);
  const students = createStudentProvisionStore(database);
  const administrativePermissions =
    createAdministrativePermissionStore(database);
  const permissionGrants = createPermissionGrantStore(database);
  const permissionChangeAudits = createPermissionChangeAuditStore(database);
  const studentProfiles = createStudentStore(database);
  const teacherProfiles = createTeacherStore(database);
  const privateClassStore = createPrismaPrivateClassStore(database);
  const teacherAssignments = createTeacherAssignmentStore(database);
  const teacherRelatedStudents = createTeacherRelatedStudentsStore(database);
  const courses = createCourseStore(database);
  const groups = createGroupStore(database);
  const enrollments = createEnrollmentStore(database);
  const scheduleOptions = createScheduleOptionStore(database);
  const classSessions = createClassSessionStore(database);
  const attendances = createAttendanceStore(database);
  const classNotes = createClassNoteStore(database);
  const materials = createMaterialStore(database);
  const onlineCourses = createOnlineCourseStore(database);
  const finance = createFinanceStore(database);
  const paymentSubmissions = createPrismaPaymentSubmissionStore(database);
  const membershipStore = createPrismaMembershipStore(database);
  const membership = createMembershipService(membershipStore);
  const blabla2go = createBlabla2GoService(
    createPrismaBlabla2GoOfferStore(database),
  );
  const objectStorage = createObjectStorage(env);
  const notificationStore = createNotificationStore(database);
  const emailTemplates = createEmailTemplateStore(database);
  const notificationAudience = createNotificationAudience(database);
  const resendEmailSender = createResendEmailSender({
    apiKey: env.RESEND_API_KEY || undefined,
    fromEmail: env.RESEND_FROM_EMAIL || undefined,
    enabled: env.NOTIFICATIONS_ENABLED,
    logger,
  });
  const notificationPublisher = createNotificationPublisher({
    store: notificationStore,
    email: resendEmailSender,
    logger,
    appPublicUrl,
    emailTemplates,
  });
  // Marketing campaigns share Resend credentials but not the Notification publisher (#72).
  const marketingStore = createPrismaMarketingStore(database);
  const marketing = createMarketingService({
    store: marketingStore,
    emailSender: resendEmailSender,
  });
  const studentApplications = createPrismaStudentApplicationStore(database);
  const passwordReset = createPasswordResetService({
    users,
    tokens: createPrismaPasswordResetStore(database),
    notifications: notificationPublisher,
    appPublicUrl,
  });
  const accountInvitations = createAccountInvitationService({
    users,
    tokens: createPrismaAccountInvitationStore(database),
    notifications: notificationPublisher,
    appPublicUrl,
  });
  const changePassword = createChangePasswordService({
    users,
    notifications: notificationPublisher,
  });
  registerAfterPaymentSucceeded(async (result) => {
    await confirmPrivateBookingForCharge(
      privateClassStore,
      result.charge.id,
    );
  });
  registerAfterPaymentSucceeded(async (result) => {
    const student = await notificationAudience.studentById(
      result.payment.studentId,
    );
    if (!student) return;
    const amountLabel = `${(Number(result.payment.amountMinor) / 100).toFixed(2)} ${result.payment.currency}`;
    await notifyPaymentSucceeded(notificationPublisher, {
      userId: student.userId,
      email: student.email,
      displayName: student.displayName,
      amountLabel,
      paymentId: result.payment.id,
      chargeId: result.charge.id,
    });
  });
  const googleMeet = createGoogleMeetService({
    credentials: parseGoogleMeetCredentials(env),
    logger,
  });
  const zoomMeeting = createZoomMeetingService({
    credentials: parseZoomMeetingCredentials(env),
    logger,
  });
  const startedAt = Date.now();

  const authOptions = {
    authService,
    sessionCodec,
    cookieName: 'academia_session',
  } as const;

  const app = createApp({
    logger,
    allowedOrigins: parseAllowedOrigins(env.CORS_ALLOWED_ORIGINS),
    health: {
      environment: env.NODE_ENV,
      isDatabaseReachable: () => isDatabaseReachable(database),
      configurationIssues: () => evaluateConfiguration(env),
      uptimeSeconds: () => Math.floor((Date.now() - startedAt) / 1000),
    },
    auth: {
      authService,
      sessionCodec,
      cookie: {
        name: 'academia_session',
        secure: env.NODE_ENV === 'production',
        ttlSeconds: env.AUTH_SESSION_TTL,
      },
      passwordReset,
      accountInvitations,
      changePassword,
      users,
      permissionGrants,
      academyTimezone: getAcademyBusinessConfig(env).businessTimezone,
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
      notifications: notificationPublisher,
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
      students: studentProfiles,
      permissionGrants,
      notifications: notificationPublisher,
      accountInvitations,
    },
    studentHub: {
      authenticate: authOptions,
      students: studentProfiles,
      materials,
      attendances,
      academy: getAcademyBusinessConfig(env),
      finance,
      paymentSubmissions,
      objectStorage,
      notifications: notificationPublisher,
      notificationAudience,
      appPublicUrl:
        env.APP_PUBLIC_URL ||
        process.env['NEXT_PUBLIC_APP_URL'] ||
        'http://localhost:3000',
      paymentCredentials: {
        mercadopagoAccessToken: env.MERCADOPAGO_ACCESS_TOKEN,
        mercadopagoWebhookSecret: env.MERCADOPAGO_WEBHOOK_SECRET,
        stripeSecretKey: env.STRIPE_SECRET_KEY,
        stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET,
        appPublicUrl:
          env.APP_PUBLIC_URL ||
          process.env['NEXT_PUBLIC_APP_URL'] ||
          'http://localhost:3000',
        apiPublicUrl: env.API_PUBLIC_URL || undefined,
        requireWebhookSignature: env.NODE_ENV === 'production',
        allowLiveMercadoPagoInDev: env.MERCADOPAGO_ALLOW_LIVE_IN_DEV,
        nodeEnv: env.NODE_ENV,
        forceStubs: env.NODE_ENV === 'test',
      },
    },
    studentOnlineCourses: {
      authenticate: authOptions,
      onlineCourses,
      students: studentProfiles,
      storage: objectStorage,
      urlTtls: {
        uploadUrlTtlSeconds: env.MATERIAL_UPLOAD_URL_TTL_SECONDS,
        downloadUrlTtlSeconds: env.MATERIAL_DOWNLOAD_URL_TTL_SECONDS,
      },
    },
    teacherHub: {
      authenticate: authOptions,
      teachers: teacherProfiles,
      relatedStudents: teacherRelatedStudents,
      materials,
      attendances,
      academy: getAcademyBusinessConfig(env),
      getGlobalAcademyPercentage: async () =>
        (await getOrCreateFinanceSettings(finance)).academyPercentage,
    },
    teacherRegistry: {
      authenticate: authOptions,
      teachers: teacherProfiles,
      permissionGrants,
      notifications: notificationPublisher,
      accountInvitations,
      objectStorage,
      getGlobalAcademyPercentage: async () =>
        (await getOrCreateFinanceSettings(finance)).academyPercentage,
    },
    studentTeacherAssignment: {
      authenticate: authOptions,
      assignments: teacherAssignments,
      permissionGrants,
      notifications: notificationPublisher,
      audience: notificationAudience,
    },
    studentTeacherCatalog: {
      authenticate: authOptions,
      students: studentProfiles,
      teachers: teacherProfiles,
      assignments: teacherAssignments,
      notifications: notificationPublisher,
      audience: notificationAudience,
      objectStorage,
    },
    privateClasses: {
      authenticate: authOptions,
      privateClasses: privateClassStore,
      finance,
      permissionGrants,
      objectStorage,
      resolveStudentId: async (userId) => {
        const student = await studentProfiles.findByUserId(userId);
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
      academy: getAcademyBusinessConfig(env),
      permissionGrants,
      teachers: teacherProfiles,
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
      teachers: teacherProfiles,
      students: studentProfiles,
      academy: getAcademyBusinessConfig(env),
      permissionGrants,
      finance,
      notifications: notificationPublisher,
      audience: notificationAudience,
      googleMeet,
      zoomMeeting,
    },
    materials: {
      authenticate: authOptions,
      materials,
      storage: objectStorage,
      teachers: teacherProfiles,
      students: studentProfiles,
      permissionGrants,
      sizeLimits: {
        maxPdfBytes: env.MATERIAL_MAX_PDF_BYTES,
        maxImageBytes: env.MATERIAL_MAX_IMAGE_BYTES,
        maxAudioBytes: env.MATERIAL_MAX_AUDIO_BYTES,
      },
      urlTtls: {
        uploadUrlTtlSeconds: env.MATERIAL_UPLOAD_URL_TTL_SECONDS,
        downloadUrlTtlSeconds: env.MATERIAL_DOWNLOAD_URL_TTL_SECONDS,
      },
      logError: (payload, message) => {
        logger.error(payload, message);
      },
    },
    publicOnlineCourses: {
      onlineCourses,
    },
    onlineCourses: {
      authenticate: authOptions,
      onlineCourses,
      permissionGrants,
      storage: objectStorage,
      sizeLimits: {
        maxPdfBytes: env.MATERIAL_MAX_PDF_BYTES,
        maxImageBytes: env.MATERIAL_MAX_IMAGE_BYTES,
        maxAudioBytes: env.MATERIAL_MAX_AUDIO_BYTES,
      },
      urlTtls: {
        uploadUrlTtlSeconds: env.MATERIAL_UPLOAD_URL_TTL_SECONDS,
        downloadUrlTtlSeconds: env.MATERIAL_DOWNLOAD_URL_TTL_SECONDS,
      },
      logError: (payload, message) => {
        logger.error(payload, message);
      },
    },
    finance: {
      authenticate: authOptions,
      finance,
      permissionGrants,
      students: studentProfiles,
      teachers: teacherProfiles,
      paymentSubmissions,
      objectStorage,
      paymentCredentials: {
        mercadopagoAccessToken: env.MERCADOPAGO_ACCESS_TOKEN,
        mercadopagoWebhookSecret: env.MERCADOPAGO_WEBHOOK_SECRET,
        stripeSecretKey: env.STRIPE_SECRET_KEY,
        stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET,
        appPublicUrl:
          env.APP_PUBLIC_URL ||
          process.env['NEXT_PUBLIC_APP_URL'] ||
          'http://localhost:3000',
        apiPublicUrl: env.API_PUBLIC_URL || undefined,
        requireWebhookSignature: env.NODE_ENV === 'production',
        allowLiveMercadoPagoInDev: env.MERCADOPAGO_ALLOW_LIVE_IN_DEV,
        nodeEnv: env.NODE_ENV,
        forceStubs: env.NODE_ENV === 'test',
      },
    },
    membership: {
      authenticate: authOptions,
      membership,
      cronSecret: env.MEMBERSHIP_LAPSE_CRON_SECRET,
      lapse: {
        subscriptions: membershipStore,
        setStudentAccessScope: async (studentId, accessScope) => {
          await studentProfiles.updateAccessScope(studentId, accessScope);
        },
        runAtomically: (work) =>
          database.$transaction((tx) =>
            work({
              subscriptions: createPrismaMembershipSubscriptionStore(tx),
              setStudentAccessScope: async (studentId, accessScope) => {
                await tx.student.update({
                  where: { id: studentId },
                  data: { accessScope },
                });
              },
            }),
          ),
      },
    },
    blabla2go: {
      authenticate: authOptions,
      blabla2go,
    },
    studentMembership: {
      authenticate: authOptions,
      students: studentProfiles,
      membership,
      subscriptions: membershipStore,
      finance,
      paymentSubmissions,
      objectStorage,
      notifications: notificationPublisher,
      notificationAudience,
      appPublicUrl,
      paymentCredentials: {
        mercadopagoAccessToken: env.MERCADOPAGO_ACCESS_TOKEN,
        mercadopagoWebhookSecret: env.MERCADOPAGO_WEBHOOK_SECRET,
        stripeSecretKey: env.STRIPE_SECRET_KEY,
        stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET,
        appPublicUrl:
          env.APP_PUBLIC_URL ||
          process.env['NEXT_PUBLIC_APP_URL'] ||
          'http://localhost:3000',
        apiPublicUrl: env.API_PUBLIC_URL || undefined,
        requireWebhookSignature: env.NODE_ENV === 'production',
        allowLiveMercadoPagoInDev: env.MERCADOPAGO_ALLOW_LIVE_IN_DEV,
        nodeEnv: env.NODE_ENV,
        forceStubs: env.NODE_ENV === 'test',
      },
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
      emailTemplates,
      googleMeet,
      zoomMeeting,
      notificationsEnabled: env.NOTIFICATIONS_ENABLED,
      notificationsConfigured:
        env.NOTIFICATIONS_ENABLED &&
        env.RESEND_API_KEY.length > 0 &&
        env.RESEND_FROM_EMAIL.length > 0,
    },
    marketing: {
      authenticate: authOptions,
      marketing,
      marketingStore,
      objectStorage,
    },
    studentApplications: {
      authenticate: authOptions,
      applications: studentApplications,
      students: studentProfiles,
      assignments: teacherAssignments,
      permissionGrants,
      accountInvitations,
      notifications: notificationPublisher,
      emailSender: resendEmailSender,
      financeStaff: () => notificationAudience.financeStaff(),
    },
    docsEnabled: isApiDocsEnabled(env),
  });

  return {
    app,
    database,
    env,
    googleMeetConfigured: googleMeet.isConfigured(),
    zoomConfigured: zoomMeeting.isConfigured(),
  };
}
