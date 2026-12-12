import {
  addCivilDays,
  createPaymentSubmissionRequestSchema,
  createReceiptUploadRequestSchema,
  isCourseServiceType,
  moneyMinorToString,
  studentAttendanceListQuerySchema,
  zonedLocalDateTimeToUtc,
  type MaterialListResponse,
  type PaymentSubmissionListResponse,
  type PaymentSubmissionResponse,
  type ReceiptDownloadResponse,
  type ReceiptUploadResponse,
  type StudentAttendanceListResponse,
  type StudentFinanceCheckoutResponse,
  type StudentFinanceResponse,
  type StudentResponse,
} from '@academia/shared';
import { Router } from 'express';
import type { AcademyBusinessConfig } from '../../domain/academy/academy-config.js';
import type { AttendanceStore } from '../../domain/attendance/attendance-service.js';
import {
  FinanceConflictError,
  FinanceInvalidTransitionError,
  FinanceNotFoundError,
  FinanceValidationError,
} from '../../domain/finance/finance-errors.js';
import {
  createPaymentSubmission,
  listStudentPaymentSubmissions,
  serializePaymentSubmission,
} from '../../domain/finance/payment-submission-service.js';
import type { PaymentSubmissionStore } from '../../domain/finance/payment-submission-types.js';
import {
  completeReceiptUpload,
  getOwnedReceiptDownloadUrl,
  startReceiptUpload,
} from '../../domain/finance/receipt-storage-service.js';
import { startStudentCheckout } from '../../domain/finance/student-checkout.js';
import {
  getStudentFinancePortal,
  serializeStudentFinancePayment,
} from '../../domain/finance/student-finance-portal.js';
import type { FinanceStore } from '../../domain/finance/finance-store.js';
import {
  listEntitledMaterialsForStudent,
  type MaterialStore,
} from '../../domain/materials/material-service.js';
import {
  StudentNotFoundError,
  toStudentDto,
  type StudentStore,
} from '../../domain/students/student-service.js';
import type { NotificationAudienceResolver } from '../../domain/notifications/notification-audience.js';
import { notifyPaymentSubmissionReceived } from '../../domain/notifications/notification-hooks.js';
import type { NotificationPublisher } from '../../domain/notifications/notification-types.js';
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

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function pathId(raw: string | string[] | undefined): string | undefined {
  return typeof raw === 'string' ? raw : raw?.[0];
}

export function mapStudentFinanceError(error: unknown): never {
  if (error instanceof FinanceValidationError) {
    throw new BadRequestError(error.message);
  }
  if (error instanceof FinanceNotFoundError) {
    throw new NotFoundError(error.message);
  }
  if (
    error instanceof FinanceConflictError ||
    error instanceof FinanceInvalidTransitionError
  ) {
    throw new ConflictError(error.message);
  }
  // Provider credential / upstream failures (e.g. MP 401 invalid access token).
  if (
    error instanceof Error &&
    /Mercado Pago preference failed/i.test(error.message)
  ) {
    const unauthorized = /\(401\)|invalid access token/i.test(error.message);
    throw new BadRequestError(
      unauthorized
        ? 'Mercado Pago rechazó el Access Token de prueba. Actualizá MERCADOPAGO_ACCESS_TOKEN (credenciales TEST del panel) y recreá el contenedor API.'
        : 'No pudimos crear el checkout en Mercado Pago. Intentá de nuevo o revisá la configuración del proveedor.',
    );
  }
  if (
    error instanceof Error &&
    /Stripe Checkout Session failed/i.test(error.message)
  ) {
    throw new BadRequestError(
      'No pudimos crear el checkout en Stripe. Revisá STRIPE_SECRET_KEY (sk_test_) y recreá el contenedor API.',
    );
  }
  throw error;
}

export interface StudentHubDependencies {
  authenticate: AuthenticateOptions;
  students: StudentStore;
  materials: MaterialStore;
  attendances: AttendanceStore;
  academy: AcademyBusinessConfig;
  /** Optional until wired — required for student finance portal + checkout. */
  finance?: FinanceStore;
  paymentCredentials?: import('../../domain/finance/payment-provider.js').PaymentProviderCredentials;
  /** Transfer receipt submissions (T3+). */
  paymentSubmissions?: PaymentSubmissionStore;
  /** Private object storage for receipt binaries (T4+). */
  objectStorage?: ObjectStoragePort;
  notifications?: NotificationPublisher;
  notificationAudience?: NotificationAudienceResolver;
  appPublicUrl?: string;
}

/**
 * Student Hub self-scoped routes.
 * All identity comes from the session — never from a client-supplied studentId.
 */
export function createStudentHubRouter({
  authenticate: authOptions,
  students,
  materials,
  attendances,
  academy,
  finance,
  paymentCredentials,
  paymentSubmissions,
  objectStorage,
  notifications,
  notificationAudience,
  appPublicUrl,
}: StudentHubDependencies): Router {
  const router = Router();

  router.get('/students/me', authenticate(authOptions), (req, res, next) => {
    void (async () => {
      try {
        const user = req.user!;
        if (user.role !== 'STUDENT') {
          throw new ForbiddenError('Only students can access this resource.');
        }
        const record = await students.findByUserId(user.id);
        if (!record) {
          throw new NotFoundError('Student profile not found.');
        }
        const body: StudentResponse = { student: toStudentDto(record) };
        res.status(200).json(body);
      } catch (error) {
        if (error instanceof StudentNotFoundError) {
          next(new NotFoundError(error.message));
          return;
        }
        next(error);
      }
    })();
  });

  router.get(
    '/students/me/materials',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          const user = req.user!;
          if (user.role !== 'STUDENT') {
            throw new ForbiddenError('Only students can access this resource.');
          }
          const record = await students.findByUserId(user.id);
          if (!record) {
            throw new NotFoundError('Student profile not found.');
          }
          const list = await listEntitledMaterialsForStudent(
            materials,
            record.id,
          );
          const body: MaterialListResponse = { materials: list };
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.get(
    '/students/me/attendance',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          const user = req.user!;
          if (user.role !== 'STUDENT') {
            throw new ForbiddenError('Only students can access this resource.');
          }
          const record = await students.findByUserId(user.id);
          if (!record) {
            throw new NotFoundError('Student profile not found.');
          }

          const parsed = studentAttendanceListQuerySchema.safeParse(req.query);
          if (!parsed.success) {
            throw new BadRequestError(
              parsed.error.issues[0]?.message ??
                'Valid from and to civil dates are required.',
            );
          }

          const rangeStart = zonedLocalDateTimeToUtc(
            parsed.data.from,
            '00:00',
            academy.businessTimezone,
          );
          const rangeEndExclusive = zonedLocalDateTimeToUtc(
            addCivilDays(parsed.data.to, 1),
            '00:00',
            academy.businessTimezone,
          );

          const rows = await attendances.listForStudentInRange({
            studentId: record.id,
            rangeStart,
            rangeEndExclusive,
          });

          const body: StudentAttendanceListResponse = {
            from: parsed.data.from,
            to: parsed.data.to,
            attendances: rows.map((row) => {
              const serviceType = row.classSession.group.course.serviceType;
              if (!isCourseServiceType(serviceType)) {
                throw new Error(
                  `Invalid course serviceType: ${serviceType}`,
                );
              }
              return {
                id: row.id,
                classSessionId: row.classSessionId,
                studentId: row.studentId,
                status: row.status,
                createdAt: row.createdAt.toISOString(),
                updatedAt: row.updatedAt.toISOString(),
                classSession: {
                  id: row.classSession.id,
                  startAt: row.classSession.startAt.toISOString(),
                  endAt: row.classSession.endAt.toISOString(),
                  group: {
                    id: row.classSession.group.id,
                    name: row.classSession.group.name,
                    course: {
                      id: row.classSession.group.course.id,
                      name: row.classSession.group.course.name,
                      serviceType,
                    },
                  },
                },
              };
            }),
          };
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.get(
    '/students/me/finance',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          if (!finance) {
            throw new NotFoundError('Finance is not available.');
          }
          const user = req.user!;
          if (user.role !== 'STUDENT') {
            throw new ForbiddenError('Only students can access this resource.');
          }
          const record = await students.findByUserId(user.id);
          if (!record) {
            throw new NotFoundError('Student profile not found.');
          }
          const body: StudentFinanceResponse = await getStudentFinancePortal(
            finance,
            record.id,
          );
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.post(
    '/students/me/finance/charges/:chargeId/pay',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          if (!finance) {
            throw new NotFoundError('Finance is not available.');
          }
          const user = req.user!;
          if (user.role !== 'STUDENT') {
            throw new ForbiddenError('Only students can access this resource.');
          }
          const record = await students.findByUserId(user.id);
          if (!record) {
            throw new NotFoundError('Student profile not found.');
          }
          const chargeId = pathId(req.params.chargeId);
          if (!chargeId || !UUID_RE.test(chargeId)) {
            throw new BadRequestError('Valid chargeId is required.');
          }
          const checkout = await startStudentCheckout(finance, {
            studentId: record.id,
            chargeId,
            createdByUserId: user.id,
            credentials: paymentCredentials,
          });
          const body: StudentFinanceCheckoutResponse = {
            payment: serializeStudentFinancePayment(checkout.payment),
            checkoutUrl: checkout.checkoutUrl,
          };
          res.status(201).json(body);
        } catch (error) {
          mapStudentFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.get(
    '/students/me/finance/submissions',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          if (!paymentSubmissions) {
            throw new NotFoundError('Payment submissions are not available.');
          }
          const user = req.user!;
          if (user.role !== 'STUDENT') {
            throw new ForbiddenError('Only students can access this resource.');
          }
          const record = await students.findByUserId(user.id);
          if (!record) {
            throw new NotFoundError('Student profile not found.');
          }
          const chargeIdRaw = req.query['chargeId'];
          const chargeId =
            typeof chargeIdRaw === 'string' && UUID_RE.test(chargeIdRaw)
              ? chargeIdRaw
              : undefined;
          const rows = await listStudentPaymentSubmissions(paymentSubmissions, {
            studentId: record.id,
            chargeId,
          });
          const body: PaymentSubmissionListResponse = {
            submissions: rows.map(serializePaymentSubmission),
          };
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.post(
    '/students/me/finance/submissions',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          if (!finance || !paymentSubmissions) {
            throw new NotFoundError('Payment submissions are not available.');
          }
          const user = req.user!;
          if (user.role !== 'STUDENT') {
            throw new ForbiddenError('Only students can access this resource.');
          }
          const record = await students.findByUserId(user.id);
          if (!record) {
            throw new NotFoundError('Student profile not found.');
          }
          const parsed = createPaymentSubmissionRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError(parsed.error.issues[0]?.message ?? 'Invalid body.');
          }
          const created = await createPaymentSubmission(
            finance,
            paymentSubmissions,
            {
              studentId: record.id,
              actorUserId: user.id,
              body: parsed.data,
            },
          );
          // Best-effort staff alert — never blocks saving the submission (T7).
          try {
            const recipients =
              (await notificationAudience?.financeStaff()) ?? [];
            const base = (appPublicUrl ?? '').replace(/\/$/, '');
            await notifyPaymentSubmissionReceived(notifications, {
              recipients,
              studentName: `${record.firstName} ${record.lastName}`.trim(),
              chargeId: created.chargeId,
              submissionId: created.id,
              reportedAmountLabel: `${moneyMinorToString(created.reportedAmountMinor)} ${created.reportedCurrency}`,
              paidAtIso: created.paidAt.toISOString(),
              reviewPath: `${base}/dashboard/finance/submissions`,
            });
          } catch {
            // Swallow — persistence already succeeded.
          }
          const body: PaymentSubmissionResponse = {
            submission: serializePaymentSubmission(created),
          };
          res.status(201).json(body);
        } catch (error) {
          mapStudentFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.post(
    '/students/me/finance/submissions/:submissionId/receipt/upload',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          if (!paymentSubmissions || !objectStorage) {
            throw new NotFoundError('Receipt storage is not available.');
          }
          const user = req.user!;
          if (user.role !== 'STUDENT') {
            throw new ForbiddenError('Only students can access this resource.');
          }
          const record = await students.findByUserId(user.id);
          if (!record) {
            throw new NotFoundError('Student profile not found.');
          }
          const submissionId = pathId(req.params.submissionId);
          if (!submissionId || !UUID_RE.test(submissionId)) {
            throw new BadRequestError('Valid submissionId is required.');
          }
          const parsed = createReceiptUploadRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              parsed.error.issues[0]?.message ?? 'Invalid body.',
            );
          }
          const body: ReceiptUploadResponse = await startReceiptUpload(
            paymentSubmissions,
            objectStorage,
            {
              studentId: record.id,
              submissionId,
              body: parsed.data,
            },
          );
          res.status(201).json(body);
        } catch (error) {
          mapStudentFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.post(
    '/students/me/finance/submissions/:submissionId/receipt/complete',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          if (!paymentSubmissions || !objectStorage) {
            throw new NotFoundError('Receipt storage is not available.');
          }
          const user = req.user!;
          if (user.role !== 'STUDENT') {
            throw new ForbiddenError('Only students can access this resource.');
          }
          const record = await students.findByUserId(user.id);
          if (!record) {
            throw new NotFoundError('Student profile not found.');
          }
          const submissionId = pathId(req.params.submissionId);
          if (!submissionId || !UUID_RE.test(submissionId)) {
            throw new BadRequestError('Valid submissionId is required.');
          }
          const submission = await completeReceiptUpload(
            paymentSubmissions,
            objectStorage,
            { studentId: record.id, submissionId },
          );
          const body: PaymentSubmissionResponse = { submission };
          res.status(200).json(body);
        } catch (error) {
          mapStudentFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.get(
    '/students/me/finance/submissions/:submissionId/receipt',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          if (!paymentSubmissions || !objectStorage) {
            throw new NotFoundError('Receipt storage is not available.');
          }
          const user = req.user!;
          if (user.role !== 'STUDENT') {
            throw new ForbiddenError('Only students can access this resource.');
          }
          const record = await students.findByUserId(user.id);
          if (!record) {
            throw new NotFoundError('Student profile not found.');
          }
          const submissionId = pathId(req.params.submissionId);
          if (!submissionId || !UUID_RE.test(submissionId)) {
            throw new BadRequestError('Valid submissionId is required.');
          }
          const body: ReceiptDownloadResponse = await getOwnedReceiptDownloadUrl(
            paymentSubmissions,
            objectStorage,
            { studentId: record.id, submissionId },
          );
          res.status(200).json(body);
        } catch (error) {
          mapStudentFinanceError(error);
        }
      })().catch(next);
    },
  );

  return router;
}
