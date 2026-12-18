import {
  approveStudentApplicationRequestSchema,
  createStudentApplicationRequestSchema,
  createStudentApplicationResponseSchema,
  rejectStudentApplicationRequestSchema,
  studentApplicationListQuerySchema,
  studentApplicationListResponseSchema,
  studentApplicationResponseSchema,
  type StudentApplicationListResponse,
  type StudentApplicationResponse,
} from '@academia/shared';
import { Router } from 'express';
import type { PermissionGrantStore } from '../../domain/authorization/has-permission.js';
import type { TeacherAssignmentStore } from '../../domain/assignments/assignment-service.js';
import { AssignmentValidationError } from '../../domain/assignments/assignment-service.js';
import type { AccountInvitationService } from '../../domain/identity/account-invitation-service.js';
import type { NotificationAudience } from '../../domain/notifications/notification-audience.js';
import type {
  EmailSender,
  NotificationPublisher,
} from '../../domain/notifications/notification-types.js';
import {
  approveStudentApplication,
  getStudentApplication,
  listStudentApplications,
  rejectStudentApplication,
  StudentApplicationConflictError,
  StudentApplicationNotFoundError,
  StudentApplicationValidationError,
  submitStudentApplication,
} from '../../domain/student-applications/student-application-service.js';
import type { StudentApplicationStore } from '../../domain/student-applications/student-application-types.js';
import {
  StudentConflictError,
  type StudentStore,
} from '../../domain/students/student-service.js';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../errors.js';
import {
  authenticate,
  type AuthenticateOptions,
} from '../middleware/authenticate.js';
import { requirePermission } from '../middleware/require-permission.js';
import { rateLimit } from '../middleware/rate-limit.js';

export interface StudentApplicationsDependencies {
  authenticate: AuthenticateOptions;
  applications: StudentApplicationStore;
  students: StudentStore;
  assignments: TeacherAssignmentStore;
  permissionGrants: PermissionGrantStore;
  accountInvitations?: AccountInvitationService;
  notifications?: NotificationPublisher;
  emailSender?: EmailSender;
  financeStaff?: () => Promise<NotificationAudience[]>;
}

export function createStudentApplicationsRouter({
  authenticate: authOptions,
  applications,
  students,
  assignments,
  permissionGrants,
  accountInvitations,
  notifications,
  emailSender,
  financeStaff,
}: StudentApplicationsDependencies): Router {
  const router = Router();

  router.post(
    '/public/student-applications',
    rateLimit({ windowMs: 60_000, maxAttempts: 10 }),
    (req, res, next) => {
      void (async () => {
        try {
          const parsed = createStudentApplicationRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid email, firstName and lastName are required.',
            );
          }
          const result = await submitStudentApplication(
            applications,
            students,
            parsed.data,
            { notifications, financeStaff },
          );
          res
            .status(201)
            .json(createStudentApplicationResponseSchema.parse(result));
        } catch (error) {
          if (error instanceof StudentApplicationConflictError) {
            next(new ConflictError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.get(
    '/student-applications',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'students', 'read'),
    (req, res, next) => {
      void (async () => {
        try {
          const query = studentApplicationListQuerySchema.safeParse(req.query);
          if (!query.success) {
            throw new BadRequestError('Invalid status filter.');
          }
          const body: StudentApplicationListResponse = {
            applications: await listStudentApplications(
              applications,
              query.data.status,
            ),
          };
          studentApplicationListResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.get(
    '/student-applications/:id',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'students', 'read'),
    (req, res, next) => {
      void (async () => {
        try {
          const rawId = req.params['id'];
          const id = typeof rawId === 'string' ? rawId : rawId?.[0];
          if (!id) throw new BadRequestError('Application id is required.');
          const application = await getStudentApplication(applications, id);
          const body: StudentApplicationResponse = { application };
          studentApplicationResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          if (error instanceof StudentApplicationNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.post(
    '/student-applications/:id/approve',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'students', 'create'),
    (req, res, next) => {
      void (async () => {
        try {
          const rawId = req.params['id'];
          const id = typeof rawId === 'string' ? rawId : rawId?.[0];
          if (!id) throw new BadRequestError('Application id is required.');
          const parsed = approveStudentApplicationRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError('A valid placement level is required.');
          }
          const result = await approveStudentApplication(
            applications,
            students,
            assignments,
            accountInvitations,
            id,
            parsed.data,
            req.user!.id,
          );
          const body = {
            application: result.application,
            student: result.student,
          };
          res.status(200).json(body);
        } catch (error) {
          if (error instanceof StudentApplicationNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          if (
            error instanceof StudentApplicationValidationError ||
            error instanceof AssignmentValidationError
          ) {
            next(new BadRequestError(error.message));
            return;
          }
          if (
            error instanceof StudentApplicationConflictError ||
            error instanceof StudentConflictError
          ) {
            next(new ConflictError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.post(
    '/student-applications/:id/reject',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'students', 'create'),
    (req, res, next) => {
      void (async () => {
        try {
          const rawId = req.params['id'];
          const id = typeof rawId === 'string' ? rawId : rawId?.[0];
          if (!id) throw new BadRequestError('Application id is required.');
          const parsed = rejectStudentApplicationRequestSchema.safeParse(
            req.body ?? {},
          );
          if (!parsed.success) {
            throw new BadRequestError('Invalid rejection payload.');
          }
          const application = await rejectStudentApplication(
            applications,
            id,
            parsed.data,
            req.user!.id,
            emailSender,
          );
          const body: StudentApplicationResponse = { application };
          res.status(200).json(body);
        } catch (error) {
          if (error instanceof StudentApplicationNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          if (error instanceof StudentApplicationValidationError) {
            next(new BadRequestError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  return router;
}
