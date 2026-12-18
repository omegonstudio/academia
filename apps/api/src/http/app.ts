import express, { type Express } from 'express';
import { pinoHttp } from 'pino-http';
import type { Logger } from 'pino';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { cors } from './middleware/cors.js';
import {
  createAdministrativesRouter,
  type AdministrativesDependencies,
} from './routes/administratives.js';
import { createAuthRouter, type AuthDependencies } from './routes/auth.js';
import {
  createDirectorsRouter,
  type DirectorsDependencies,
} from './routes/directors.js';
import { createHealthRouter, type HealthDependencies } from './routes/health.js';
import {
  createStudentsRouter,
  type StudentsDependencies,
} from './routes/students.js';
import {
  createStudentRegistryRouter,
  type StudentRegistryDependencies,
} from './routes/student-registry.js';
import {
  createStudentHubRouter,
  type StudentHubDependencies,
} from './routes/student-hub.js';
import {
  createTeacherHubRouter,
  type TeacherHubDependencies,
} from './routes/teacher-hub.js';
import {
  createTeacherRegistryRouter,
  type TeacherRegistryDependencies,
} from './routes/teacher-registry.js';
import {
  createStudentTeacherAssignmentRouter,
  type StudentTeacherAssignmentDependencies,
} from './routes/student-teacher-assignment.js';
import {
  createStudentTeacherCatalogRouter,
  type StudentTeacherCatalogDependencies,
} from './routes/student-teacher-catalog.js';
import {
  createPrivateClassesRouter,
  type PrivateClassesDependencies,
} from './routes/private-classes.js';
import {
  createCoursesRouter,
  type CoursesDependencies,
} from './routes/courses.js';
import {
  createGroupsRouter,
  type GroupsDependencies,
} from './routes/groups.js';
import {
  createScheduleOptionsRouter,
  type ScheduleOptionsDependencies,
} from './routes/schedule-options.js';
import {
  createClassSessionsRouter,
  type ClassSessionsDependencies,
} from './routes/classes.js';
import {
  createTeachersRouter,
  type TeachersDependencies,
} from './routes/teachers.js';
import {
  createAdministrativePermissionsRouter,
  type AdministrativePermissionsDependencies,
} from './routes/administrative-permissions.js';
import { createDocsRouter } from './routes/docs.js';
import {
  createMaterialsRouter,
  type MaterialsDependencies,
} from './routes/materials.js';
import {
  createFinanceRouter,
  type FinanceDependencies,
} from './routes/finance.js';
import {
  createBlabla2GoRouter,
  type Blabla2GoDependencies,
} from './routes/blabla2go.js';
import {
  createMembershipRouter,
  type MembershipDependencies,
} from './routes/membership.js';
import {
  createStudentMembershipRouter,
  type StudentMembershipDependencies,
} from './routes/student-membership.js';
import {
  createNotificationsRouter,
  type NotificationsDependencies,
} from './routes/notifications.js';
import {
  createEmailTemplatesRouter,
  type EmailTemplatesDependencies,
} from './routes/email-templates.js';
import {
  createMarketingRouter,
  type MarketingDependencies,
} from './routes/marketing.js';
import {
  createStudentApplicationsRouter,
  type StudentApplicationsDependencies,
} from './routes/student-applications.js';
import {
  createOnlineCoursesRouter,
  type OnlineCoursesDependencies,
} from './routes/online-courses.js';
import {
  createPublicOnlineCoursesRouter,
  type PublicOnlineCoursesDependencies,
} from './routes/public-online-courses.js';
import {
  createStudentOnlineCoursesRouter,
  type StudentOnlineCoursesDependencies,
} from './routes/student-online-courses.js';

export interface AppDependencies {
  logger: Logger;
  allowedOrigins: string[];
  health: HealthDependencies;
  auth: AuthDependencies;
  directors: DirectorsDependencies;
  administratives: AdministrativesDependencies;
  teachers: TeachersDependencies;
  students: StudentsDependencies;
  studentRegistry: StudentRegistryDependencies;
  studentHub: StudentHubDependencies;
  studentOnlineCourses: StudentOnlineCoursesDependencies;
  teacherHub: TeacherHubDependencies;
  teacherRegistry: TeacherRegistryDependencies;
  studentTeacherAssignment: StudentTeacherAssignmentDependencies;
  studentTeacherCatalog: StudentTeacherCatalogDependencies;
  privateClasses: PrivateClassesDependencies;
  courses: CoursesDependencies;
  groups: GroupsDependencies;
  scheduleOptions: ScheduleOptionsDependencies;
  classSessions: ClassSessionsDependencies;
  materials: MaterialsDependencies;
  onlineCourses: OnlineCoursesDependencies;
  publicOnlineCourses: PublicOnlineCoursesDependencies;
  finance: FinanceDependencies;
  membership: MembershipDependencies;
  blabla2go: Blabla2GoDependencies;
  studentMembership: StudentMembershipDependencies;
  administrativePermissions: AdministrativePermissionsDependencies;
  notifications: NotificationsDependencies;
  emailTemplates: EmailTemplatesDependencies;
  marketing: MarketingDependencies;
  studentApplications: StudentApplicationsDependencies;
  /** When true, mounts GET /openapi.json and Swagger UI at /docs. */
  docsEnabled?: boolean;
}

/**
 * Builds the Express application from injected dependencies.
 *
 * Kept free of process concerns (port binding, signal handling, database
 * construction) so tests can exercise the real middleware stack.
 */
export function createApp({
  logger,
  allowedOrigins,
  health,
  auth,
  directors,
  administratives,
  teachers,
  students,
  studentRegistry,
  studentHub,
  studentOnlineCourses,
  teacherHub,
  teacherRegistry,
  studentTeacherAssignment,
  studentTeacherCatalog,
  privateClasses,
  courses,
  groups,
  scheduleOptions,
  classSessions,
  materials,
  onlineCourses,
  publicOnlineCourses,
  finance,
  membership,
  blabla2go,
  studentMembership,
  administrativePermissions,
  notifications,
  emailTemplates,
  marketing,
  studentApplications,
  docsEnabled = true,
}: AppDependencies): Express {
  const app = express();

  // Required for req.ip to reflect the client when running behind the
  // Next.js proxy or an ingress.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    pinoHttp({
      logger,
      // Health probes run continuously; keep them out of the log at info level.
      autoLogging: {
        ignore: (req) => req.url === '/health',
      },
    }),
  );

  app.use(cors(allowedOrigins));
  app.use(
    express.json({
      // Marketing CSV/Excel import can send up to ~2k contact rows.
      limit: '1mb',
      verify: (req, _res, buf) => {
        // Stripe webhook HMAC needs the exact raw bytes.
        (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
      },
    }),
  );

  app.use(createHealthRouter(health));
  app.use(createAuthRouter(auth));
  app.use(createDirectorsRouter(directors));
  app.use(createAdministrativesRouter(administratives));
  app.use(createTeachersRouter(teachers));
  app.use(createStudentsRouter(students));
  app.use(createStudentHubRouter(studentHub));
  app.use(createStudentOnlineCoursesRouter(studentOnlineCourses));
  app.use(createStudentRegistryRouter(studentRegistry));
  // Teacher Hub before registry so `/teachers/me` is not captured by `:id`.
  app.use(createTeacherHubRouter(teacherHub));
  app.use(createTeacherRegistryRouter(teacherRegistry));
  // `/students/me/teacher*` before `/students/:id/teacher` so `:id` never captures `me`.
  app.use(createStudentTeacherCatalogRouter(studentTeacherCatalog));
  app.use(createPrivateClassesRouter(privateClasses));
  app.use(createStudentTeacherAssignmentRouter(studentTeacherAssignment));
  app.use(createCoursesRouter(courses));
  app.use(createGroupsRouter(groups));
  app.use(createScheduleOptionsRouter(scheduleOptions));
  app.use(createClassSessionsRouter(classSessions));
  app.use(createMaterialsRouter(materials));
  // Public catalogue before admin `/online-courses/:id`.
  app.use(createPublicOnlineCoursesRouter(publicOnlineCourses));
  app.use(createOnlineCoursesRouter(onlineCourses));
  app.use(createFinanceRouter(finance));
  app.use(createMembershipRouter(membership));
  // Public landing content (`/public/blabla2go`) + staff admin (`/blabla2go/offer`).
  app.use(createBlabla2GoRouter(blabla2go));
  app.use(createStudentMembershipRouter(studentMembership));
  app.use(createAdministrativePermissionsRouter(administrativePermissions));
  app.use(createNotificationsRouter(notifications));
  app.use(createEmailTemplatesRouter(emailTemplates));
  // Marketing: public subscribe/blog + SA/Director admin (DECISIONS #72).
  app.use(createMarketingRouter(marketing));
  // Public /registro intake + staff approve/reject (MVP go-live).
  app.use(createStudentApplicationsRouter(studentApplications));

  if (docsEnabled) {
    app.use(createDocsRouter());
  }

  app.use(notFoundHandler());
  app.use(errorHandler(logger));

  return app;
}
