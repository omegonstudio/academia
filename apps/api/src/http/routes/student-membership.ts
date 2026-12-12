import {
  membershipCheckoutRequestSchema,
  membershipCheckoutResponseSchema,
  studentMembershipResponseSchema,
  type MembershipCheckoutResponse,
  type SessionUser,
  type StudentFinanceCheckoutResponse,
  type StudentMembershipResponse,
} from '@academia/shared';
import { Router } from 'express';
import type { FinanceStore } from '../../domain/finance/finance-store.js';
import { serializeStudentFinancePayment } from '../../domain/finance/student-finance-portal.js';
import { startStudentCheckout } from '../../domain/finance/student-checkout.js';
import type { PaymentProviderCredentials } from '../../domain/finance/payment-provider.js';
import {
  checkoutMembership,
  getStudentMembershipState,
} from '../../domain/membership/membership-checkout.js';
import {
  MembershipConflictError,
  MembershipNotFoundError,
  MembershipValidationError,
} from '../../domain/membership/membership-errors.js';
import {
  toStudentMembershipChargeDto,
  toStudentMembershipSubscriptionDto,
} from '../../domain/membership/membership-http-serialize.js';
import type { MembershipService } from '../../domain/membership/membership-service.js';
import type { MembershipSubscriptionStore } from '../../domain/membership/membership-store.js';
import type { StudentStore } from '../../domain/students/student-service.js';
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
import { mapStudentFinanceError } from './student-hub.js';

export interface StudentMembershipDependencies {
  authenticate: AuthenticateOptions;
  students: StudentStore;
  membership: MembershipService;
  subscriptions: MembershipSubscriptionStore;
  finance: FinanceStore;
  paymentCredentials?: PaymentProviderCredentials;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** PSP return URLs for membership: the limited shell can only reach this page. */
function membershipReturnUrls(
  credentials: PaymentProviderCredentials | undefined,
): { successUrl: string; cancelUrl: string } | undefined {
  const base = credentials?.appPublicUrl?.replace(/\/$/, '');
  if (!base) return undefined;
  return {
    successUrl: `${base}/dashboard/membership?paid=1`,
    cancelUrl: `${base}/dashboard/membership?cancelled=1`,
  };
}

function mapMembershipError(error: unknown): never {
  if (error instanceof MembershipValidationError) {
    throw new BadRequestError(error.message);
  }
  if (error instanceof MembershipNotFoundError) {
    throw new NotFoundError(error.message);
  }
  if (error instanceof MembershipConflictError) {
    throw new ConflictError(error.message);
  }
  return mapStudentFinanceError(error);
}

/**
 * Student self-service membership (S11-MEM-05, #65/#66).
 *
 * Identity always comes from the session. These paths sit under the
 * `/students/me/membership*` allowlist so MEMBERSHIP_ONLY students can reach
 * them. Plan selection never grants access: only a SUCCEEDED Payment does.
 */
export function createStudentMembershipRouter({
  authenticate: authOptions,
  students,
  membership,
  subscriptions,
  finance,
  paymentCredentials,
}: StudentMembershipDependencies): Router {
  const router = Router();

  async function requireStudent(user: SessionUser) {
    if (user.role !== 'STUDENT') {
      throw new ForbiddenError('Only students can access this resource.');
    }
    const record = await students.findByUserId(user.id);
    if (!record) throw new NotFoundError('Student profile not found.');
    return record;
  }

  router.get(
    '/students/me/membership',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          const record = await requireStudent(req.user!);
          const state = await getStudentMembershipState(
            { subscriptions, finance },
            record.id,
          );
          const body: StudentMembershipResponse = {
            accessScope: record.accessScope,
            subscription: state.subscription
              ? toStudentMembershipSubscriptionDto(state.subscription)
              : null,
            openCharge: state.openCharge
              ? toStudentMembershipChargeDto(state.openCharge)
              : null,
          };
          studentMembershipResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          mapMembershipError(error);
        }
      })().catch(next);
    },
  );

  router.post(
    '/students/me/membership/checkout',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          const record = await requireStudent(req.user!);
          const parsed = membershipCheckoutRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError('A valid planId is required.');
          }
          const result = await checkoutMembership(
            { plans: membership, subscriptions, finance },
            {
              studentId: record.id,
              planId: parsed.data.planId,
              actorUserId: req.user!.id,
            },
          );
          const body: MembershipCheckoutResponse = {
            subscription: toStudentMembershipSubscriptionDto(
              result.subscription,
            ),
            charge: toStudentMembershipChargeDto(result.charge),
          };
          membershipCheckoutResponseSchema.parse(body);
          res.status(result.created ? 201 : 200).json(body);
        } catch (error) {
          mapMembershipError(error);
        }
      })().catch(next);
    },
  );

  // Membership-scoped pay: the generic `/students/me/finance/**` hub is blocked
  // for MEMBERSHIP_ONLY students, and this path only accepts membership Charges.
  router.post(
    '/students/me/membership/charges/:chargeId/pay',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          const record = await requireStudent(req.user!);
          const raw = req.params['chargeId'];
          const chargeId = typeof raw === 'string' ? raw : raw?.[0];
          if (!chargeId || !UUID_RE.test(chargeId)) {
            throw new BadRequestError('Valid chargeId is required.');
          }
          const charge = await finance.findChargeById(chargeId);
          if (
            !charge ||
            charge.studentId !== record.id ||
            !charge.subscriptionId
          ) {
            throw new NotFoundError('Charge not found.');
          }
          const checkout = await startStudentCheckout(finance, {
            studentId: record.id,
            chargeId: charge.id,
            createdByUserId: req.user!.id,
            credentials: paymentCredentials,
            returnUrls: membershipReturnUrls(paymentCredentials),
          });
          const body: StudentFinanceCheckoutResponse = {
            payment: serializeStudentFinancePayment(checkout.payment),
            checkoutUrl: checkout.checkoutUrl,
          };
          res.status(201).json(body);
        } catch (error) {
          mapMembershipError(error);
        }
      })().catch(next);
    },
  );

  return router;
}
