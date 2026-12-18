import {
  createPrivateClassBookingRequestSchema,
  createTeacherAvailabilityWindowRequestSchema,
  createTeacherPrivateOfferRequestSchema,
  privateClassBookingResponseSchema,
  privateClassSlotListResponseSchema,
  teacherAvailabilityWindowListResponseSchema,
  teacherPrivateOfferListResponseSchema,
  teacherPrivateOfferResponseSchema,
  updateTeacherPrivateOfferRequestSchema,
  type PrivateClassBookingResponse,
  type PrivateClassSlotListResponse,
  type TeacherAvailabilityWindowListResponse,
  type TeacherPrivateOfferListResponse,
  type TeacherPrivateOfferResponse,
} from '@academia/shared';
import { Router } from 'express';
import type { PermissionGrantStore } from '../../domain/authorization/has-permission.js';
import {
  createPrivateBooking,
  createPrivateOffer,
  createTeacherWindow,
  listAdminPrivateOffers,
  listOfferSlots,
  listStudentPrivateOffers,
  listTeacherWindows,
  PrivateClassConflictError,
  PrivateClassNotFoundError,
  PrivateClassValidationError,
  toBookingDto,
  updatePrivateOffer,
} from '../../domain/private-classes/private-class-service.js';
import type { PrivateClassOfferStore } from '../../domain/private-classes/private-class-types.js';
import {
  listOpenPackageCharges,
  studentCanAcceptNewClassDebt,
} from '../../domain/finance/student-class-debt.js';
import { startStudentCheckout } from '../../domain/finance/student-checkout.js';
import type { FinanceStore } from '../../domain/finance/finance-store.js';
import type { ObjectStoragePort } from '../../storage/object-storage.js';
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

function pathId(value: string | string[] | undefined): string | undefined {
  return typeof value === 'string' ? value : value?.[0];
}

export interface PrivateClassesDependencies {
  authenticate: AuthenticateOptions;
  privateClasses: PrivateClassOfferStore;
  finance: FinanceStore;
  permissionGrants: PermissionGrantStore;
  objectStorage?: ObjectStoragePort;
  resolveStudentId: (userId: string) => Promise<string | null>;
}

export function createPrivateClassesRouter({
  authenticate: authOptions,
  privateClasses,
  finance,
  permissionGrants,
  objectStorage,
  resolveStudentId,
}: PrivateClassesDependencies): Router {
  const router = Router();

  router.get(
    '/students/me/private-class-offers',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          if (req.user!.role !== 'STUDENT') {
            throw new ForbiddenError();
          }
          const offers = await listStudentPrivateOffers(
            privateClasses,
            objectStorage,
          );
          const body: TeacherPrivateOfferListResponse = { offers };
          teacherPrivateOfferListResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.get(
    '/students/me/private-class-offers/:offerId/slots',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          if (req.user!.role !== 'STUDENT') {
            throw new ForbiddenError();
          }
          const offerId = pathId(req.params['offerId']);
          if (!offerId) throw new BadRequestError('offerId is required.');
          const from = typeof req.query.from === 'string' ? req.query.from : '';
          const to = typeof req.query.to === 'string' ? req.query.to : '';
          const slots = await listOfferSlots(privateClasses, offerId, from, to);
          const body: PrivateClassSlotListResponse = { slots };
          privateClassSlotListResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          if (error instanceof PrivateClassNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          if (error instanceof PrivateClassValidationError) {
            next(new BadRequestError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.post(
    '/students/me/private-class-bookings',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          if (req.user!.role !== 'STUDENT') {
            throw new ForbiddenError();
          }
          const studentId = await resolveStudentId(req.user!.id);
          if (!studentId) throw new ForbiddenError();
          const parsed = createPrivateClassBookingRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid offerId and startsAt are required.',
            );
          }
          if ((await listOpenPackageCharges(finance, studentId)).length > 0) {
            throw new ConflictError(
              'Tenés un paquete o membresía pendiente de pago. Regularizalo antes de reservar.',
            );
          }
          if (!(await studentCanAcceptNewClassDebt(finance, studentId))) {
            throw new ConflictError(
              'Ya tenés una clase adeudada. Pagala antes de reservar otra.',
            );
          }
          const booking = await createPrivateBooking(privateClasses, {
            studentId,
            createdByUserId: req.user!.id,
            body: parsed.data,
          });
          const checkout = await startStudentCheckout(finance, {
            studentId,
            chargeId: booking.chargeId,
            createdByUserId: req.user!.id,
          });
          const body: PrivateClassBookingResponse = {
            booking: toBookingDto(booking, checkout.checkoutUrl),
          };
          privateClassBookingResponseSchema.parse(body);
          res.status(201).json(body);
        } catch (error) {
          if (error instanceof PrivateClassNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          if (error instanceof PrivateClassValidationError) {
            next(new BadRequestError(error.message));
            return;
          }
          if (error instanceof PrivateClassConflictError) {
            next(new ConflictError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.get(
    '/students/me/private-class-bookings/:id',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          if (req.user!.role !== 'STUDENT') {
            throw new ForbiddenError();
          }
          const studentId = await resolveStudentId(req.user!.id);
          if (!studentId) throw new ForbiddenError();
          const id = pathId(req.params['id']);
          if (!id) throw new BadRequestError('Booking id is required.');
          const booking = await privateClasses.findBookingById(id);
          if (!booking || booking.studentId !== studentId) {
            throw new NotFoundError('Booking not found.');
          }
          const body: PrivateClassBookingResponse = {
            booking: toBookingDto(booking),
          };
          privateClassBookingResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.get(
    '/private-class-offers',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'teachers', 'read'),
    (_req, res, next) => {
      void (async () => {
        try {
          const offers = await listAdminPrivateOffers(
            privateClasses,
            objectStorage,
          );
          const body: TeacherPrivateOfferListResponse = { offers };
          teacherPrivateOfferListResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.post(
    '/private-class-offers',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'teachers', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          const parsed = createTeacherPrivateOfferRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid teacherId, courseId and title are required.',
            );
          }
          const offer = await createPrivateOffer(
            privateClasses,
            parsed.data,
            objectStorage,
          );
          const body: TeacherPrivateOfferResponse = { offer };
          teacherPrivateOfferResponseSchema.parse(body);
          res.status(201).json(body);
        } catch (error) {
          if (error instanceof PrivateClassValidationError) {
            next(new BadRequestError(error.message));
            return;
          }
          if (error instanceof PrivateClassConflictError) {
            next(new ConflictError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.patch(
    '/private-class-offers/:id',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'teachers', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          const id = pathId(req.params['id']);
          if (!id) throw new BadRequestError('Offer id is required.');
          const parsed = updateTeacherPrivateOfferRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError('Provide at least one field to update.');
          }
          const offer = await updatePrivateOffer(
            privateClasses,
            id,
            parsed.data,
            objectStorage,
          );
          const body: TeacherPrivateOfferResponse = { offer };
          teacherPrivateOfferResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          if (error instanceof PrivateClassNotFoundError) {
            next(new NotFoundError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.get(
    '/teachers/:teacherId/availability-windows',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'teachers', 'read'),
    (req, res, next) => {
      void (async () => {
        try {
          const teacherId = pathId(req.params['teacherId']);
          if (!teacherId) throw new BadRequestError('teacherId is required.');
          const windows = await listTeacherWindows(privateClasses, teacherId);
          const body: TeacherAvailabilityWindowListResponse = { windows };
          teacherAvailabilityWindowListResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.post(
    '/teachers/:teacherId/availability-windows',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'teachers', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          const teacherId = pathId(req.params['teacherId']);
          if (!teacherId) throw new BadRequestError('teacherId is required.');
          const parsed =
            createTeacherAvailabilityWindowRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid dayOfWeek, startMinute and endMinute are required.',
            );
          }
          const window = await createTeacherWindow(
            privateClasses,
            teacherId,
            parsed.data,
          );
          res.status(201).json({ window });
        } catch (error) {
          if (error instanceof PrivateClassValidationError) {
            next(new BadRequestError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  router.delete(
    '/teachers/:teacherId/availability-windows/:windowId',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'teachers', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          const teacherId = pathId(req.params['teacherId']);
          const windowId = pathId(req.params['windowId']);
          if (!teacherId || !windowId) {
            throw new BadRequestError('teacherId and windowId are required.');
          }
          const deleted = await privateClasses.deleteWindow(
            windowId,
            teacherId,
          );
          if (!deleted) throw new NotFoundError('Window not found.');
          res.status(204).send();
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  return router;
}
