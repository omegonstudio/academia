import {
  createTeacherAvatarUploadRequestSchema,
  createTeacherRequestSchema,
  updateTeacherRequestSchema,
  type AcademyPercentage,
  type SessionUser,
  type TeacherAvatarUploadResponse,
  type TeacherListResponse,
  type TeacherResponse,
} from '@academia/shared';
import { Router } from 'express';
import type { PermissionGrantStore } from '../../domain/authorization/has-permission.js';
import { hasPermission } from '../../domain/authorization/has-permission.js';
import {
  clearTeacherAvatar,
  completeTeacherAvatarUpload,
  resolveTeacherAvatarUrl,
  startTeacherAvatarUpload,
} from '../../domain/teachers/teacher-avatar-service.js';
import {
  createTeacher,
  deleteTeacher,
  getTeacher,
  listTeachers,
  purgeTeacher,
  TeacherConflictError,
  TeacherDeleteBlockedError,
  TeacherNotFoundError,
  TeacherStillActiveError,
  TeacherValidationError,
  updateTeacher,
  type TeacherStore,
} from '../../domain/teachers/teacher-service.js';
import type { AccountInvitationService } from '../../domain/identity/account-invitation-service.js';
import { notifyUserCreated } from '../../domain/notifications/notification-hooks.js';
import type { NotificationPublisher } from '../../domain/notifications/notification-types.js';
import type { ObjectStoragePort } from '../../storage/object-storage.js';
import { hashPassword } from '../../lib/password.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../errors.js';
import {
  authenticate,
  type AuthenticateOptions,
} from '../middleware/authenticate.js';
import { requirePermission } from '../middleware/require-permission.js';

function canMutateCompensation(role: SessionUser['role']): boolean {
  return role === 'SUPER_ADMIN' || role === 'DIRECTOR';
}

export interface TeacherRegistryDependencies {
  authenticate: AuthenticateOptions;
  teachers: TeacherStore;
  permissionGrants: PermissionGrantStore;
  getGlobalAcademyPercentage: () => Promise<AcademyPercentage>;
  notifications?: NotificationPublisher;
  accountInvitations?: AccountInvitationService;
  objectStorage?: ObjectStoragePort;
}

async function mayReadTeacher(
  grants: PermissionGrantStore,
  user: SessionUser,
  teacherUserId: string,
): Promise<boolean> {
  if (await hasPermission(grants, user.role, 'teachers', 'read')) {
    return true;
  }
  return user.role === 'TEACHER' && user.id === teacherUserId;
}

/**
 * Academic teacher registry (`/teachers`).
 * Identity provisioning remains at `POST /users/teachers`.
 */
export function createTeacherRegistryRouter({
  authenticate: authOptions,
  teachers,
  permissionGrants,
  getGlobalAcademyPercentage,
  notifications,
  accountInvitations,
  objectStorage,
}: TeacherRegistryDependencies): Router {
  const router = Router();
  const resolveAvatar = (key: string | null) =>
    resolveTeacherAvatarUrl(objectStorage, key);

  router.get(
    '/teachers',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'teachers', 'read'),
    (_req, res, next) => {
      void (async () => {
        try {
          const global = await getGlobalAcademyPercentage();
          const body: TeacherListResponse = {
            teachers: await listTeachers(teachers, global, resolveAvatar),
          };
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.post(
    '/teachers',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'teachers', 'create'),
    (req, res, next) => {
      void (async () => {
        try {
          const parsed = createTeacherRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid email, firstName, lastName and level are required.',
            );
          }

          if (
            parsed.data.academyPercentageOverride !== undefined &&
            !canMutateCompensation(req.user!.role)
          ) {
            throw new ForbiddenError(
              'Only SUPER_ADMIN or DIRECTOR may set academyPercentageOverride.',
            );
          }

          const global = await getGlobalAcademyPercentage();
          const teacher = await createTeacher(
            teachers,
            parsed.data,
            hashPassword,
            global,
          );
          const displayName =
            `${teacher.firstName} ${teacher.lastName}`.trim();
          if (!parsed.data.password && accountInvitations) {
            await accountInvitations.issueInvite({
              userId: teacher.userId,
              email: teacher.email,
              displayName,
              roleLabel: 'docente',
            });
          } else {
            await notifyUserCreated(notifications, {
              userId: teacher.userId,
              email: teacher.email,
              roleLabel: 'docente',
              displayName,
            });
          }
          const body: TeacherResponse = { teacher };
          res.status(201).json(body);
        } catch (error) {
          if (error instanceof TeacherConflictError) {
            next(new ConflictError(error.message));
            return;
          }
          if (error instanceof TeacherValidationError) {
            next(new BadRequestError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.get('/teachers/:id', authenticate(authOptions), (req, res, next) => {
    void (async () => {
      try {
        const rawId = req.params['id'];
        const id = typeof rawId === 'string' ? rawId : rawId?.[0];
        if (!id) throw new BadRequestError('Teacher id is required.');

        const global = await getGlobalAcademyPercentage();
        const teacher = await getTeacher(
          teachers,
          id,
          global,
          resolveAvatar,
        );
        const allowed = await mayReadTeacher(
          permissionGrants,
          req.user!,
          teacher.userId,
        );
        if (!allowed) {
          throw new ForbiddenError();
        }

        const body: TeacherResponse = { teacher };
        res.status(200).json(body);
      } catch (error) {
        if (error instanceof TeacherNotFoundError) {
          next(new NotFoundError(error.message));
          return;
        }
        next(error);
      }
    })();
  });

  router.patch(
    '/teachers/:id',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'teachers', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          const rawId = req.params['id'];
          const id = typeof rawId === 'string' ? rawId : rawId?.[0];
          if (!id) throw new BadRequestError('Teacher id is required.');

          const parsed = updateTeacherRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              'Provide at least one of firstName, lastName, level, availability, isActive or academyPercentageOverride.',
            );
          }

          if (
            parsed.data.academyPercentageOverride !== undefined &&
            !canMutateCompensation(req.user!.role)
          ) {
            throw new ForbiddenError(
              'Only SUPER_ADMIN or DIRECTOR may set academyPercentageOverride.',
            );
          }

          const global = await getGlobalAcademyPercentage();
          const teacher = await updateTeacher(
            teachers,
            id,
            parsed.data,
            global,
          );
          const body: TeacherResponse = { teacher };
          res.status(200).json(body);
        } catch (error) {
          if (error instanceof TeacherNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          if (error instanceof TeacherValidationError) {
            next(new BadRequestError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.delete(
    '/teachers/:id',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'teachers', 'delete'),
    (req, res, next) => {
      void (async () => {
        try {
          const rawId = req.params['id'];
          const id = typeof rawId === 'string' ? rawId : rawId?.[0];
          if (!id) throw new BadRequestError('Teacher id is required.');

          const global = await getGlobalAcademyPercentage();
          const teacher = await deleteTeacher(teachers, id, global);
          const body: TeacherResponse = { teacher };
          res.status(200).json(body);
        } catch (error) {
          if (error instanceof TeacherNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.post(
    '/teachers/:id/avatar/upload',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'teachers', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          if (!objectStorage) {
            throw new BadRequestError('Object storage is not configured.');
          }
          const rawId = req.params['id'];
          const id = typeof rawId === 'string' ? rawId : rawId?.[0];
          if (!id) throw new BadRequestError('Teacher id is required.');
          const parsed = createTeacherAvatarUploadRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid mimeType, sizeBytes and originalFilename are required.',
            );
          }
          const body: TeacherAvatarUploadResponse =
            await startTeacherAvatarUpload(teachers, objectStorage, {
              teacherId: id,
              body: parsed.data,
            });
          res.status(200).json(body);
        } catch (error) {
          if (error instanceof TeacherNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          if (error instanceof TeacherValidationError) {
            next(new BadRequestError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.post(
    '/teachers/:id/avatar/complete',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'teachers', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          if (!objectStorage) {
            throw new BadRequestError('Object storage is not configured.');
          }
          const rawId = req.params['id'];
          const id = typeof rawId === 'string' ? rawId : rawId?.[0];
          if (!id) throw new BadRequestError('Teacher id is required.');
          await completeTeacherAvatarUpload(teachers, objectStorage, id);
          const global = await getGlobalAcademyPercentage();
          const teacher = await getTeacher(
            teachers,
            id,
            global,
            resolveAvatar,
          );
          const body: TeacherResponse = { teacher };
          res.status(200).json(body);
        } catch (error) {
          if (error instanceof TeacherNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          if (error instanceof TeacherValidationError) {
            next(new BadRequestError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.delete(
    '/teachers/:id/avatar',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'teachers', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          const rawId = req.params['id'];
          const id = typeof rawId === 'string' ? rawId : rawId?.[0];
          if (!id) throw new BadRequestError('Teacher id is required.');
          await clearTeacherAvatar(teachers, objectStorage, id);
          const global = await getGlobalAcademyPercentage();
          const teacher = await getTeacher(
            teachers,
            id,
            global,
            resolveAvatar,
          );
          const body: TeacherResponse = { teacher };
          res.status(200).json(body);
        } catch (error) {
          if (error instanceof TeacherNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.delete(
    '/teachers/:id/permanent',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'teachers', 'delete'),
    (req, res, next) => {
      void (async () => {
        try {
          const rawId = req.params['id'];
          const id = typeof rawId === 'string' ? rawId : rawId?.[0];
          if (!id) throw new BadRequestError('Teacher id is required.');

          await purgeTeacher(teachers, id);
          res.status(204).send();
        } catch (error) {
          if (error instanceof TeacherNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          if (
            error instanceof TeacherStillActiveError ||
            error instanceof TeacherDeleteBlockedError
          ) {
            next(new ConflictError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  return router;
}
