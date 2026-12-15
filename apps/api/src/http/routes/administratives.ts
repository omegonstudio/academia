import {
  createAdministrativeRequestSchema,
  updateAdministrativeRequestSchema,
  type AdministrativeListResponse,
  type AdministrativeResponse,
  type SessionUser,
} from '@academia/shared';
import { Router } from 'express';
import type { PermissionGrantStore } from '../../domain/authorization/has-permission.js';
import {
  AdministrativeDeleteBlockedError,
  AdministrativeNotFoundError,
  AdministrativeStillActiveError,
  deleteAdministrative,
  getAdministrative,
  listAdministratives,
  provisionAdministrativeWithProfile,
  purgeAdministrative,
  RoleConflictError,
  updateAdministrative,
  type AdministrativeStore,
} from '../../domain/administratives/administrative-service.js';
import type { AdministrativeProvisionStore } from '../../domain/identity/provision-administrative.js';
import { notifyUserCreated } from '../../domain/notifications/notification-hooks.js';
import type { NotificationPublisher } from '../../domain/notifications/notification-types.js';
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

export interface AdministrativesDependencies {
  authenticate: AuthenticateOptions;
  administratives: AdministrativeProvisionStore;
  administrativeProfiles: AdministrativeStore;
  permissionGrants: PermissionGrantStore;
  notifications?: NotificationPublisher;
}

/**
 * Administrative provisioning + HR registry (#55 + AMP-04).
 *
 * POST /users/administratives — create identity + profile (users.create).
 * GET/PATCH /administratives — list/detail/update (users.read / users.update).
 * DELETE /administratives/:id — soft-deactivate (users.update; catalog has no users.delete).
 * DELETE /administratives/:id/permanent — hard delete only when already inactive.
 * Salary fields: SUPER_ADMIN / DIRECTOR only.
 */
export function createAdministrativesRouter({
  authenticate: authOptions,
  administratives,
  administrativeProfiles,
  permissionGrants,
  notifications,
}: AdministrativesDependencies): Router {
  const router = Router();

  router.post(
    '/users/administratives',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'users', 'create'),
    (req, res, next) => {
      void (async () => {
        try {
          const parsed = createAdministrativeRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              'A valid email, password (min. 12 characters) and optional name/salary are required.',
            );
          }

          if (
            (parsed.data.salaryAmountMinor !== undefined ||
              parsed.data.salaryCurrency !== undefined) &&
            !canMutateCompensation(req.user!.role)
          ) {
            throw new ForbiddenError(
              'Only SUPER_ADMIN or DIRECTOR may set administrative salary.',
            );
          }

          const { outcome, administrative } =
            await provisionAdministrativeWithProfile(
              administratives,
              administrativeProfiles,
              parsed.data,
            );
          if (outcome === 'created') {
            await notifyUserCreated(notifications, {
              userId: administrative.userId,
              email: administrative.email,
              roleLabel: 'administrativo/a',
              displayName:
                `${administrative.firstName} ${administrative.lastName}`.trim(),
            });
          }
          const body: AdministrativeResponse = { administrative };
          res.status(outcome === 'created' ? 201 : 200).json(body);
        } catch (error) {
          if (error instanceof RoleConflictError) {
            next(new ConflictError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.get(
    '/administratives',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'users', 'read'),
    (_req, res, next) => {
      void (async () => {
        try {
          const body: AdministrativeListResponse = {
            administratives: await listAdministratives(administrativeProfiles),
          };
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.get(
    '/administratives/:id',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'users', 'read'),
    (req, res, next) => {
      void (async () => {
        try {
          const rawId = req.params['id'];
          const id = typeof rawId === 'string' ? rawId : rawId?.[0];
          if (!id) throw new BadRequestError('Administrative id is required.');
          const administrative = await getAdministrative(
            administrativeProfiles,
            id,
          );
          const body: AdministrativeResponse = { administrative };
          res.status(200).json(body);
        } catch (error) {
          if (error instanceof AdministrativeNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.patch(
    '/administratives/:id',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'users', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          const rawId = req.params['id'];
          const id = typeof rawId === 'string' ? rawId : rawId?.[0];
          if (!id) throw new BadRequestError('Administrative id is required.');

          const parsed = updateAdministrativeRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              'Provide at least one of firstName, lastName, isActive or salary fields.',
            );
          }

          if (
            (parsed.data.salaryAmountMinor !== undefined ||
              parsed.data.salaryCurrency !== undefined) &&
            !canMutateCompensation(req.user!.role)
          ) {
            throw new ForbiddenError(
              'Only SUPER_ADMIN or DIRECTOR may set administrative salary.',
            );
          }

          const administrative = await updateAdministrative(
            administrativeProfiles,
            id,
            parsed.data,
          );
          const body: AdministrativeResponse = { administrative };
          res.status(200).json(body);
        } catch (error) {
          if (error instanceof AdministrativeNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.delete(
    '/administratives/:id',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'users', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          const rawId = req.params['id'];
          const id = typeof rawId === 'string' ? rawId : rawId?.[0];
          if (!id) throw new BadRequestError('Administrative id is required.');

          const administrative = await deleteAdministrative(
            administrativeProfiles,
            id,
          );
          const body: AdministrativeResponse = { administrative };
          res.status(200).json(body);
        } catch (error) {
          if (error instanceof AdministrativeNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.delete(
    '/administratives/:id/permanent',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'users', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          const rawId = req.params['id'];
          const id = typeof rawId === 'string' ? rawId : rawId?.[0];
          if (!id) throw new BadRequestError('Administrative id is required.');

          await purgeAdministrative(administrativeProfiles, id);
          res.status(204).send();
        } catch (error) {
          if (error instanceof AdministrativeNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          if (error instanceof AdministrativeStillActiveError) {
            next(new ConflictError(error.message));
            return;
          }
          if (error instanceof AdministrativeDeleteBlockedError) {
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
