import {
  adminPaymentSubmissionListQuerySchema,
  approvePaymentSubmissionRequestSchema,
  allocationListQuerySchema,
  chargeListQuerySchema,
  createChargeRequestSchema,
  createPaymentRequestSchema,
  createRefundRequestSchema,
  createTeacherSettlementRequestSchema,
  financeWebhookRequestSchema,
  markTeacherSettlementPaidRequestSchema,
  paymentListQuerySchema,
  reviewPaymentSubmissionRequestSchema,
  settlementListQuerySchema,
  updateFinanceSettingsRequestSchema,
  type AdminPaymentSubmissionListResponse,
  type AdminPaymentSubmissionResponse,
  type AllocationListQuery,
  type ChargeListQuery,
  type ChargeListResponse,
  type ChargeResponse,
  type FinanceSettingsResponse,
  type FinanceWebhookResponse,
  type PaymentListQuery,
  type PaymentListResponse,
  type PaymentResponse,
  type PaymentSubmissionEventListResponse,
  type ReceiptDownloadResponse,
  type RefundResponse,
  type RevenueAllocationListResponse,
  type RevenueAllocationResponse,
  type SessionUser,
  type SettlementListQuery,
  type TeacherSettlementListResponse,
  type TeacherSettlementResponse,
} from '@academia/shared';
import { Router } from 'express';
import {
  hasPermission,
  type PermissionGrantStore,
} from '../../domain/authorization/has-permission.js';
import {
  cancelCharge,
  createChargeForClassSession,
  createChargeForEnrollmentPeriod,
} from '../../domain/finance/charge-service.js';
import {
  FinanceConflictError,
  FinanceInvalidTransitionError,
  FinanceNotFoundError,
  FinanceValidationError,
} from '../../domain/finance/finance-errors.js';
import {
  serializeAllocation,
  serializeCharge,
  serializeFinanceSettings,
  serializePayment,
  serializeRefund,
  serializeSettlement,
} from '../../domain/finance/finance-http-serialize.js';
import {
  getOrCreateFinanceSettings,
  updateFinanceSettings,
} from '../../domain/finance/finance-settings-service.js';
import type { FinanceStore } from '../../domain/finance/finance-store.js';
import {
  parseMercadoPagoNotification,
  processMercadoPagoNativeWebhook,
} from '../../domain/finance/mercadopago-webhook.js';
import {
  resolvePaymentProvider,
  verifyMercadoPagoWebhookSignature,
  verifyStripeWebhookSignature,
  type PaymentProviderCredentials,
} from '../../domain/finance/payment-provider.js';
import {
  parseStripeEvent,
  processStripeNativeWebhook,
} from '../../domain/finance/stripe-webhook.js';
import {
  createPayment,
  succeedPayment,
} from '../../domain/finance/payment-service.js';
import { approvePaymentSubmission } from '../../domain/finance/payment-submission-approve-service.js';
import {
  getAdminPaymentSubmission,
  listAdminPaymentSubmissions,
  reviewPaymentSubmission,
  serializeAdminPaymentSubmission,
  serializePaymentSubmissionEvent,
} from '../../domain/finance/payment-submission-review-service.js';
import type { PaymentSubmissionStore } from '../../domain/finance/payment-submission-types.js';
import { getStaffReceiptDownloadUrl } from '../../domain/finance/receipt-storage-service.js';
import { confirmTotalRefund } from '../../domain/finance/refund-service.js';
import {
  createTeacherSettlement,
  markTeacherSettlementPaid,
} from '../../domain/finance/settlement-service.js';
import { processProviderWebhook } from '../../domain/finance/webhook-service.js';
import type { StudentStore } from '../../domain/students/student-service.js';
import type { TeacherStore } from '../../domain/teachers/teacher-service.js';
import type { ObjectStoragePort } from '../../storage/object-storage.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../errors.js';
import {
  authenticate,
  requireRole,
  type AuthenticateOptions,
} from '../middleware/authenticate.js';
import { requirePermission } from '../middleware/require-permission.js';

export interface FinanceDependencies {
  authenticate: AuthenticateOptions;
  finance: FinanceStore;
  permissionGrants: PermissionGrantStore;
  students: StudentStore;
  teachers: TeacherStore;
  paymentCredentials?: PaymentProviderCredentials;
  paymentSubmissions?: PaymentSubmissionStore;
  objectStorage?: ObjectStoragePort;
}

function pathId(raw: string | string[] | undefined): string | undefined {
  return typeof raw === 'string' ? raw : raw?.[0];
}

async function resolveStudentNameMap(
  students: StudentStore,
  studentIds: string[],
): Promise<Map<string, string>> {
  const unique = [...new Set(studentIds)];
  const entries = await Promise.all(
    unique.map(async (id) => {
      const row = await students.findById(id);
      if (!row) return [id, null] as const;
      return [id, `${row.firstName} ${row.lastName}`.trim()] as const;
    }),
  );
  const map = new Map<string, string>();
  for (const [id, name] of entries) {
    if (name) map.set(id, name);
  }
  return map;
}

function mapFinanceError(error: unknown): never {
  if (error instanceof FinanceValidationError) {
    throw new BadRequestError(error.message);
  }
  if (error instanceof FinanceNotFoundError) {
    throw new NotFoundError(error.message);
  }
  if (error instanceof FinanceConflictError) {
    throw new ConflictError(error.message);
  }
  if (error instanceof FinanceInvalidTransitionError) {
    throw new ConflictError(error.message);
  }
  throw error;
}

type FinanceReadScope =
  | { mode: 'admin' }
  | { mode: 'student'; studentId: string }
  | { mode: 'teacher'; teacherId: string };

async function resolveFinanceReadScope(
  grants: PermissionGrantStore,
  user: SessionUser,
  students: StudentStore,
  teachers: TeacherStore,
): Promise<FinanceReadScope | null> {
  if (await hasPermission(grants, user.role, 'finance', 'read')) {
    return { mode: 'admin' };
  }
  if (user.role === 'STUDENT') {
    const student = await students.findByUserId(user.id);
    if (!student) return null;
    return { mode: 'student', studentId: student.id };
  }
  if (user.role === 'TEACHER') {
    const teacher = await teachers.findByUserId(user.id);
    if (!teacher) return null;
    return { mode: 'teacher', teacherId: teacher.id };
  }
  return null;
}

function applyChargeOwnership(
  scope: FinanceReadScope,
  query: ChargeListQuery,
): ChargeListQuery | null {
  if (scope.mode === 'admin') return query;
  if (scope.mode === 'student') {
    if (query.studentId && query.studentId !== scope.studentId) return null;
    return { ...query, studentId: scope.studentId, teacherId: undefined };
  }
  if (query.teacherId && query.teacherId !== scope.teacherId) return null;
  return { ...query, teacherId: scope.teacherId, studentId: undefined };
}

function applyPaymentOwnership(
  scope: FinanceReadScope,
  query: PaymentListQuery,
): PaymentListQuery | null {
  if (scope.mode === 'admin') return query;
  if (scope.mode === 'student') {
    if (query.studentId && query.studentId !== scope.studentId) return null;
    return { ...query, studentId: scope.studentId, teacherId: undefined };
  }
  if (query.teacherId && query.teacherId !== scope.teacherId) return null;
  return { ...query, teacherId: scope.teacherId, studentId: undefined };
}

function applyAllocationOwnership(
  scope: FinanceReadScope,
  query: AllocationListQuery,
): AllocationListQuery | null {
  if (scope.mode === 'admin') return query;
  if (scope.mode === 'student') {
    if (query.studentId && query.studentId !== scope.studentId) return null;
    return { ...query, studentId: scope.studentId, teacherId: undefined };
  }
  if (query.teacherId && query.teacherId !== scope.teacherId) return null;
  return { ...query, teacherId: scope.teacherId, studentId: undefined };
}

function applySettlementOwnership(
  scope: FinanceReadScope,
  query: SettlementListQuery,
): SettlementListQuery | null {
  if (scope.mode === 'admin') return query;
  if (scope.mode === 'student') return null;
  if (query.teacherId && query.teacherId !== scope.teacherId) return null;
  return { ...query, teacherId: scope.teacherId };
}

export function createFinanceRouter({
  authenticate: authOptions,
  finance,
  permissionGrants,
  students,
  teachers,
  paymentCredentials,
  paymentSubmissions,
  objectStorage,
}: FinanceDependencies): Router {
  const router = Router();

  // --- Settings (#41: SUPER_ADMIN / DIRECTOR only for PATCH) ---------------

  router.get(
    '/finance/settings',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'finance', 'read'),
    (_req, res, next) => {
      void (async () => {
        try {
          const view = await getOrCreateFinanceSettings(finance);
          const body: FinanceSettingsResponse = {
            settings: serializeFinanceSettings(view),
          };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.patch(
    '/finance/settings',
    authenticate(authOptions),
    requireRole('SUPER_ADMIN', 'DIRECTOR'),
    (req, res, next) => {
      void (async () => {
        try {
          const parsed = updateFinanceSettingsRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              'Provide academyPercentage (40–90) and/or classCancellationNoticeHours (1–720).',
            );
          }
          const view = await updateFinanceSettings(finance, {
            ...(parsed.data.academyPercentage !== undefined
              ? { academyPercentage: parsed.data.academyPercentage }
              : {}),
            ...(parsed.data.classCancellationNoticeHours !== undefined
              ? {
                  classCancellationNoticeHours:
                    parsed.data.classCancellationNoticeHours,
                }
              : {}),
            updatedByUserId: req.user!.id,
          });
          const body: FinanceSettingsResponse = {
            settings: serializeFinanceSettings(view),
          };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  // --- Charges ------------------------------------------------------------

  router.get('/finance/charges', authenticate(authOptions), (req, res, next) => {
    void (async () => {
      try {
        const scope = await resolveFinanceReadScope(
          permissionGrants,
          req.user!,
          students,
          teachers,
        );
        if (!scope) throw new ForbiddenError();

        const parsed = chargeListQuerySchema.safeParse(req.query);
        if (!parsed.success) {
          throw new BadRequestError('Invalid charge list filters.');
        }
        const filters = applyChargeOwnership(scope, parsed.data);
        if (!filters) throw new ForbiddenError();

        const charges = await finance.listCharges(filters);
        const names = await resolveStudentNameMap(
          students,
          charges.map((c) => c.studentId),
        );
        const body: ChargeListResponse = {
          charges: charges.map((c) =>
            serializeCharge(c, names.get(c.studentId) ?? null),
          ),
        };
        res.status(200).json(body);
      } catch (error) {
        mapFinanceError(error);
      }
    })().catch(next);
  });

  router.get(
    '/finance/charges/:id',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          const id = pathId(req.params['id']);
          if (!id) throw new BadRequestError('Charge id is required.');

          const scope = await resolveFinanceReadScope(
            permissionGrants,
            req.user!,
            students,
            teachers,
          );
          if (!scope) throw new ForbiddenError();

          const charge = await finance.findChargeById(id);
          if (!charge) throw new NotFoundError('Charge not found.');

          if (scope.mode === 'student' && charge.studentId !== scope.studentId) {
            throw new ForbiddenError();
          }
          if (scope.mode === 'teacher') {
            const teacherId = await finance.resolveTeacherIdForCharge(charge);
            if (teacherId !== scope.teacherId) throw new ForbiddenError();
          }

          const names = await resolveStudentNameMap(students, [
            charge.studentId,
          ]);
          const body: ChargeResponse = {
            charge: serializeCharge(
              charge,
              names.get(charge.studentId) ?? null,
            ),
          };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.post(
    '/finance/charges',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'finance', 'create'),
    (req, res, next) => {
      void (async () => {
        try {
          const parsed = createChargeRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid charge kind (CLASS_SESSION or ENROLLMENT_PERIOD) is required.',
            );
          }
          const data = parsed.data;
          const charge =
            data.kind === 'CLASS_SESSION'
              ? await createChargeForClassSession(finance, {
                  classSessionId: data.classSessionId,
                  studentId: data.studentId,
                  createdByUserId: req.user!.id,
                  description: data.description,
                })
              : await createChargeForEnrollmentPeriod(finance, {
                  enrollmentId: data.enrollmentId,
                  periodStart: new Date(data.periodStart),
                  periodEnd: new Date(data.periodEnd),
                  createdByUserId: req.user!.id,
                  description: data.description,
                });
          const names = await resolveStudentNameMap(students, [
            charge.studentId,
          ]);
          const body: ChargeResponse = {
            charge: serializeCharge(
              charge,
              names.get(charge.studentId) ?? null,
            ),
          };
          res.status(201).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.post(
    '/finance/charges/:id/cancel',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'finance', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          const id = pathId(req.params['id']);
          if (!id) throw new BadRequestError('Charge id is required.');

          const existing = await finance.findChargeById(id);
          if (!existing) throw new NotFoundError('Charge not found.');

          const charge = await cancelCharge(finance, id);
          const names = await resolveStudentNameMap(students, [
            charge.studentId,
          ]);
          const body: ChargeResponse = {
            charge: serializeCharge(
              charge,
              names.get(charge.studentId) ?? null,
            ),
          };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  // --- Payments -----------------------------------------------------------

  router.get(
    '/finance/payments',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          const scope = await resolveFinanceReadScope(
            permissionGrants,
            req.user!,
            students,
            teachers,
          );
          if (!scope) throw new ForbiddenError();

          const parsed = paymentListQuerySchema.safeParse(req.query);
          if (!parsed.success) {
            throw new BadRequestError('Invalid payment list filters.');
          }
          const filters = applyPaymentOwnership(scope, parsed.data);
          if (!filters) throw new ForbiddenError();

          const payments = await finance.listPayments(filters);
          const body: PaymentListResponse = {
            payments: payments.map(serializePayment),
          };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.get(
    '/finance/payments/:id',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          const id = pathId(req.params['id']);
          if (!id) throw new BadRequestError('Payment id is required.');

          const scope = await resolveFinanceReadScope(
            permissionGrants,
            req.user!,
            students,
            teachers,
          );
          if (!scope) throw new ForbiddenError();

          const payment = await finance.findPaymentById(id);
          if (!payment) throw new NotFoundError('Payment not found.');

          if (
            scope.mode === 'student' &&
            payment.studentId !== scope.studentId
          ) {
            throw new ForbiddenError();
          }
          if (scope.mode === 'teacher') {
            const charge = await finance.findChargeById(payment.chargeId);
            if (!charge) throw new NotFoundError('Charge not found.');
            const teacherId = await finance.resolveTeacherIdForCharge(charge);
            if (teacherId !== scope.teacherId) throw new ForbiddenError();
          }

          const body: PaymentResponse = { payment: serializePayment(payment) };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.post(
    '/finance/payments',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'finance', 'create'),
    (req, res, next) => {
      void (async () => {
        try {
          const parsed = createPaymentRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid chargeId, provider and idempotencyKey are required.',
            );
          }

          let providerPaymentId = parsed.data.providerPaymentId ?? null;
          if (!providerPaymentId) {
            const charge = await finance.findChargeById(parsed.data.chargeId);
            if (!charge) throw new NotFoundError('Charge not found.');
            const provider = resolvePaymentProvider(
              parsed.data.provider,
              paymentCredentials,
            );
            const ref = await provider.createPayment({
              amountMinor: charge.amountMinor,
              currency: charge.currency,
              chargeId: charge.id,
              studentId: charge.studentId,
              idempotencyKey: parsed.data.idempotencyKey,
            });
            providerPaymentId = ref.providerPaymentId;
          }

          const payment = await createPayment(finance, {
            chargeId: parsed.data.chargeId,
            provider: parsed.data.provider,
            idempotencyKey: parsed.data.idempotencyKey,
            providerPaymentId,
            createdByUserId: req.user!.id,
          });
          const body: PaymentResponse = { payment: serializePayment(payment) };
          res.status(201).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.post(
    '/finance/payments/:id/succeed',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'finance', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          const id = pathId(req.params['id']);
          if (!id) throw new BadRequestError('Payment id is required.');
          const existing = await finance.findPaymentById(id);
          if (!existing) throw new NotFoundError('Payment not found.');
          if (existing.provider !== 'MANUAL') {
            throw new BadRequestError(
              'Only MANUAL payments can be marked SUCCEEDED via this endpoint. Use provider webhooks for MERCADOPAGO/STRIPE.',
            );
          }
          const result = await succeedPayment(finance, id);
          const body: PaymentResponse = {
            payment: serializePayment(result.payment),
          };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.post(
    '/finance/payments/:id/refunds',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'finance', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          const id = pathId(req.params['id']);
          if (!id) throw new BadRequestError('Payment id is required.');
          const parsed = createRefundRequestSchema.safeParse(req.body ?? {});
          if (!parsed.success) {
            throw new BadRequestError('Invalid refund payload.');
          }
          const result = await confirmTotalRefund(finance, {
            paymentId: id,
            reason: parsed.data.reason,
            createdByUserId: req.user!.id,
          });
          const body: RefundResponse = {
            refund: serializeRefund(result.refund),
            payment: serializePayment(result.payment),
          };
          res.status(201).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  // --- Allocations (read-only; immutable) ---------------------------------
  // STUDENT must use GET /students/me/finance (DECISIONS #45 / FIN-DTO):
  // allocations expose academyPercentage and split amounts.

  router.get(
    '/finance/allocations',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          const scope = await resolveFinanceReadScope(
            permissionGrants,
            req.user!,
            students,
            teachers,
          );
          if (!scope) throw new ForbiddenError();
          if (scope.mode === 'student') throw new ForbiddenError();

          const parsed = allocationListQuerySchema.safeParse(req.query);
          if (!parsed.success) {
            throw new BadRequestError('Invalid allocation list filters.');
          }
          const filters = applyAllocationOwnership(scope, parsed.data);
          if (!filters) throw new ForbiddenError();

          const allocations = await finance.listAllocations(filters);
          const body: RevenueAllocationListResponse = {
            allocations: allocations.map(serializeAllocation),
          };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.get(
    '/finance/allocations/:id',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          const id = pathId(req.params['id']);
          if (!id) throw new BadRequestError('Allocation id is required.');

          const scope = await resolveFinanceReadScope(
            permissionGrants,
            req.user!,
            students,
            teachers,
          );
          if (!scope) throw new ForbiddenError();
          if (scope.mode === 'student') throw new ForbiddenError();

          const allocation = await finance.findAllocationById(id);
          if (!allocation) throw new NotFoundError('Allocation not found.');

          if (
            scope.mode === 'teacher' &&
            allocation.teacherId !== scope.teacherId
          ) {
            throw new ForbiddenError();
          }

          const body: RevenueAllocationResponse = {
            allocation: serializeAllocation(allocation),
          };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  // --- Settlements (status OPEN → MARKED_PAID; domain has no OWED) --------

  router.get(
    '/finance/settlements',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          const scope = await resolveFinanceReadScope(
            permissionGrants,
            req.user!,
            students,
            teachers,
          );
          if (!scope) throw new ForbiddenError();

          const parsed = settlementListQuerySchema.safeParse(req.query);
          if (!parsed.success) {
            throw new BadRequestError('Invalid settlement list filters.');
          }
          const filters = applySettlementOwnership(scope, parsed.data);
          if (!filters) throw new ForbiddenError();

          const settlements = await finance.listSettlements(filters);
          const body: TeacherSettlementListResponse = {
            settlements: settlements.map(serializeSettlement),
          };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.get(
    '/finance/settlements/:id',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          const id = pathId(req.params['id']);
          if (!id) throw new BadRequestError('Settlement id is required.');

          const scope = await resolveFinanceReadScope(
            permissionGrants,
            req.user!,
            students,
            teachers,
          );
          if (!scope) throw new ForbiddenError();
          if (scope.mode === 'student') throw new ForbiddenError();

          const settlement = await finance.findSettlementById(id);
          if (!settlement) throw new NotFoundError('TeacherSettlement not found.');

          if (
            scope.mode === 'teacher' &&
            settlement.teacherId !== scope.teacherId
          ) {
            throw new ForbiddenError();
          }

          const body: TeacherSettlementResponse = {
            settlement: serializeSettlement(settlement),
          };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.post(
    '/finance/settlements',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'finance', 'create'),
    (req, res, next) => {
      void (async () => {
        try {
          const parsed = createTeacherSettlementRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid teacherId, periodStart, periodEnd and currency are required.',
            );
          }
          const settlement = await createTeacherSettlement(finance, {
            teacherId: parsed.data.teacherId,
            periodStart: new Date(parsed.data.periodStart),
            periodEnd: new Date(parsed.data.periodEnd),
            currency: parsed.data.currency,
            note: parsed.data.note,
          });
          const body: TeacherSettlementResponse = {
            settlement: serializeSettlement(settlement),
          };
          res.status(201).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.post(
    '/finance/settlements/:id/mark-paid',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'finance', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          const id = pathId(req.params['id']);
          if (!id) throw new BadRequestError('Settlement id is required.');
          const parsed = markTeacherSettlementPaidRequestSchema.safeParse(
            req.body ?? {},
          );
          if (!parsed.success) {
            throw new BadRequestError('Invalid mark-paid payload.');
          }
          const settlement = await markTeacherSettlementPaid(
            finance,
            id,
            parsed.data.note,
          );
          const body: TeacherSettlementResponse = {
            settlement: serializeSettlement(settlement),
          };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  // --- Webhooks (no session; Mercado Pago: native notifications + resource fetch)
  // IPN may use GET with ?topic=payment&id=; Webhooks use POST JSON.

  const handleMercadoPagoWebhook = (
    req: import('express').Request,
    res: import('express').Response,
    next: import('express').NextFunction,
  ) => {
    void (async () => {
      try {
        const credentials = paymentCredentials ?? {
          mercadopagoAccessToken: '',
          mercadopagoWebhookSecret: '',
          stripeSecretKey: '',
          stripeWebhookSecret: '',
          appPublicUrl: '',
        };
        const secret = credentials.mercadopagoWebhookSecret ?? '';
        const requireSignature =
          credentials.requireWebhookSignature === true || secret.length > 0;

        const query = req.query as Record<string, unknown>;
        const bodyRecord =
          req.body && typeof req.body === 'object'
            ? (req.body as Record<string, unknown>)
            : {};
        const isLegacyInbox =
          typeof bodyRecord['providerEventId'] === 'string' &&
          typeof bodyRecord['type'] === 'string' &&
          bodyRecord['data'] === undefined;

        // Legacy internal inbox — test-only. Never process in development/production.
        if (isLegacyInbox) {
          const nodeEnv =
            credentials.nodeEnv ?? process.env['NODE_ENV'] ?? 'development';
          if (nodeEnv !== 'test') {
            throw new ForbiddenError(
              'Legacy payment webhook inbox is disabled outside the test environment.',
            );
          }
          if (
            credentials.mercadopagoAccessToken.length > 0 &&
            credentials.forceStubs !== true
          ) {
            throw new BadRequestError(
              'Live Mercado Pago credentials require a native payment notification.',
            );
          }
          const parsed = financeWebhookRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid providerEventId and type are required.',
            );
          }
          const result = await processProviderWebhook(finance, {
            provider: 'MERCADOPAGO',
            providerEventId: parsed.data.providerEventId,
            type: parsed.data.type,
            paymentId: parsed.data.paymentId,
            payload: parsed.data.payload,
          });
          const body: FinanceWebhookResponse = {
            received: true,
            duplicate: result.duplicate,
            processed: result.processed,
          };
          res.status(200).json(body);
          return;
        }

        const dataId = String(
          (req.body as { data?: { id?: string | number } })?.data?.id ??
            query['data.id'] ??
            query['id'] ??
            '',
        );

        let signatureVerified = false;
        if (requireSignature) {
          if (!secret) {
            res.status(503).json({
              received: false,
              error: 'Mercado Pago webhook secret is required.',
            });
            return;
          }
          signatureVerified = verifyMercadoPagoWebhookSignature({
            secret,
            dataId,
            requestId: req.header('x-request-id') ?? undefined,
            signatureHeader: req.header('x-signature') ?? undefined,
          });
          if (!signatureVerified) {
            res.status(401).json({
              received: false,
              error: 'Invalid Mercado Pago webhook signature.',
            });
            return;
          }
        }

        const native = parseMercadoPagoNotification({
          body: req.body,
          query,
        });
        if (!native || (!native.data?.id && !native.resourceId)) {
          throw new BadRequestError(
            'Valid Mercado Pago payment notification (data.id) is required.',
          );
        }

        const result = await processMercadoPagoNativeWebhook(finance, {
          notification: native,
          credentials,
          signatureVerified: requireSignature ? signatureVerified : true,
        });
        if (result.httpStatus !== 200) {
          res.status(result.httpStatus).json({
            received: false,
            error: result.reason ?? 'Webhook rejected.',
          });
          return;
        }
        const body: FinanceWebhookResponse = {
          received: true,
          duplicate: result.duplicate,
          processed: result.processed,
        };
        res.status(200).json(body);
      } catch (error) {
        mapFinanceError(error);
      }
    })().catch(next);
  };

  router.post('/finance/webhooks/mercado-pago', handleMercadoPagoWebhook);
  router.get('/finance/webhooks/mercado-pago', handleMercadoPagoWebhook);

  router.post('/finance/webhooks/stripe', (req, res, next) => {
    void (async () => {
      try {
        const credentials = paymentCredentials ?? {
          mercadopagoAccessToken: '',
          mercadopagoWebhookSecret: '',
          stripeSecretKey: '',
          stripeWebhookSecret: '',
          appPublicUrl: '',
        };
        const secret = credentials.stripeWebhookSecret ?? '';
        const requireSignature =
          credentials.requireWebhookSignature === true || secret.length > 0;

        const bodyRecord =
          req.body && typeof req.body === 'object'
            ? (req.body as Record<string, unknown>)
            : {};
        const isLegacyInbox =
          typeof bodyRecord['providerEventId'] === 'string' &&
          typeof bodyRecord['type'] === 'string' &&
          bodyRecord['data'] === undefined;

        // Legacy internal inbox — test-only. Never process in development/production.
        if (isLegacyInbox) {
          const nodeEnv =
            credentials.nodeEnv ?? process.env['NODE_ENV'] ?? 'development';
          if (nodeEnv !== 'test') {
            throw new ForbiddenError(
              'Legacy payment webhook inbox is disabled outside the test environment.',
            );
          }
          if (
            credentials.stripeSecretKey.length > 0 &&
            credentials.forceStubs !== true
          ) {
            throw new BadRequestError(
              'Live Stripe credentials require a native Checkout Session event.',
            );
          }
          const parsed = financeWebhookRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid providerEventId and type are required.',
            );
          }
          const result = await processProviderWebhook(finance, {
            provider: 'STRIPE',
            providerEventId: parsed.data.providerEventId,
            type: parsed.data.type,
            paymentId: parsed.data.paymentId,
            payload: parsed.data.payload,
          });
          const body: FinanceWebhookResponse = {
            received: true,
            duplicate: result.duplicate,
            processed: result.processed,
          };
          res.status(200).json(body);
          return;
        }

        let signatureVerified = false;
        if (requireSignature) {
          if (!secret) {
            res.status(503).json({
              received: false,
              error: 'Stripe webhook secret is required.',
            });
            return;
          }
          const raw =
            (req as { rawBody?: Buffer }).rawBody?.toString('utf8') ??
            JSON.stringify(req.body);
          signatureVerified = verifyStripeWebhookSignature(
            raw,
            req.header('stripe-signature') ?? undefined,
            secret,
          );
          if (!signatureVerified) {
            res.status(401).json({
              received: false,
              error: 'Invalid Stripe webhook signature.',
            });
            return;
          }
        }

        const native = parseStripeEvent(req.body);
        if (!native?.type) {
          throw new BadRequestError(
            'Valid Stripe Event (type + data.object) is required.',
          );
        }

        const result = await processStripeNativeWebhook(finance, {
          event: native,
          credentials,
          signatureVerified: requireSignature ? signatureVerified : true,
        });
        if (result.httpStatus !== 200) {
          res.status(result.httpStatus).json({
            received: false,
            error: result.reason ?? 'Webhook rejected.',
          });
          return;
        }
        const body: FinanceWebhookResponse = {
          received: true,
          duplicate: result.duplicate,
          processed: result.processed,
        };
        res.status(200).json(body);
      } catch (error) {
        mapFinanceError(error);
      }
    })().catch(next);
  });

  // --- PaymentSubmission admin review tray (T5) ---------------------------

  router.get(
    '/finance/submissions',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'finance', 'read'),
    (req, res, next) => {
      void (async () => {
        try {
          if (!paymentSubmissions) {
            throw new NotFoundError('Payment submissions are not available.');
          }
          const parsed = adminPaymentSubmissionListQuerySchema.safeParse(
            req.query,
          );
          if (!parsed.success) {
            throw new BadRequestError(
              parsed.error.issues[0]?.message ?? 'Invalid query.',
            );
          }
          const result = await listAdminPaymentSubmissions(
            finance,
            paymentSubmissions,
            parsed.data,
          );
          const body: AdminPaymentSubmissionListResponse = {
            submissions: result.submissions,
            total: result.total,
            limit: parsed.data.limit,
            offset: parsed.data.offset,
          };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.get(
    '/finance/submissions/:id',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'finance', 'read'),
    (req, res, next) => {
      void (async () => {
        try {
          if (!paymentSubmissions) {
            throw new NotFoundError('Payment submissions are not available.');
          }
          const id = pathId(req.params.id);
          if (!id) throw new BadRequestError('Valid id is required.');
          const submission = await getAdminPaymentSubmission(
            finance,
            paymentSubmissions,
            id,
          );
          const body: AdminPaymentSubmissionResponse = { submission };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.get(
    '/finance/submissions/:id/events',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'finance', 'read'),
    (req, res, next) => {
      void (async () => {
        try {
          if (!paymentSubmissions) {
            throw new NotFoundError('Payment submissions are not available.');
          }
          const id = pathId(req.params.id);
          if (!id) throw new BadRequestError('Valid id is required.');
          const existing = await paymentSubmissions.findById(id);
          if (!existing) {
            throw new NotFoundError('PaymentSubmission not found.');
          }
          const events = await paymentSubmissions.listEvents(id);
          const body: PaymentSubmissionEventListResponse = {
            events: events.map(serializePaymentSubmissionEvent),
          };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.get(
    '/finance/submissions/:id/receipt',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'finance', 'read'),
    (req, res, next) => {
      void (async () => {
        try {
          if (!paymentSubmissions || !objectStorage) {
            throw new NotFoundError('Receipt storage is not available.');
          }
          const id = pathId(req.params.id);
          if (!id) throw new BadRequestError('Valid id is required.');
          const body: ReceiptDownloadResponse = await getStaffReceiptDownloadUrl(
            paymentSubmissions,
            objectStorage,
            { submissionId: id },
          );
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.post(
    '/finance/submissions/:id/review',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'finance', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          if (!paymentSubmissions) {
            throw new NotFoundError('Payment submissions are not available.');
          }
          const id = pathId(req.params.id);
          if (!id) throw new BadRequestError('Valid id is required.');
          const parsed = reviewPaymentSubmissionRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError(
              parsed.error.issues[0]?.message ?? 'Invalid body.',
            );
          }
          const updated = await reviewPaymentSubmission(paymentSubmissions, {
            submissionId: id,
            actorUserId: req.user!.id,
            body: parsed.data,
          });
          const charge = await finance.findChargeById(updated.chargeId);
          if (!charge) throw new NotFoundError('Charge not found.');
          const body: AdminPaymentSubmissionResponse = {
            submission: serializeAdminPaymentSubmission(updated, charge),
          };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  router.post(
    '/finance/submissions/:id/approve',
    authenticate(authOptions),
    requirePermission(permissionGrants, 'finance', 'update'),
    (req, res, next) => {
      void (async () => {
        try {
          if (!paymentSubmissions) {
            throw new NotFoundError('Payment submissions are not available.');
          }
          const id = pathId(req.params.id);
          if (!id) throw new BadRequestError('Valid id is required.');
          const parsed = approvePaymentSubmissionRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError(
              parsed.error.issues[0]?.message ??
                'moneyReceivedConfirmed must be true.',
            );
          }
          const submission = await approvePaymentSubmission(
            finance,
            paymentSubmissions,
            {
              submissionId: id,
              actorUserId: req.user!.id,
              body: parsed.data,
            },
          );
          const body: AdminPaymentSubmissionResponse = { submission };
          res.status(200).json(body);
        } catch (error) {
          mapFinanceError(error);
        }
      })().catch(next);
    },
  );

  return router;
}
