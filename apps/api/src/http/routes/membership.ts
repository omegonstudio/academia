import {
  createMembershipPlanRequestSchema,
  lapseExpiredMembershipsResponseSchema,
  membershipCatalogResponseSchema,
  membershipPlanHistoryResponseSchema,
  membershipPlanListResponseSchema,
  membershipPlanResponseSchema,
  parseMoneyMinor,
  reorderMembershipPlansRequestSchema,
  updateMembershipPlanRequestSchema,
  type LapseExpiredMembershipsResponse,
  type MembershipCatalogResponse,
  type MembershipPlanHistoryResponse,
  type MembershipPlanListResponse,
  type MembershipPlanResponse,
  type SessionUser,
} from '@academia/shared';
import { Router } from 'express';
import { z } from 'zod';
import {
  lapseExpiredMemberships,
  type MembershipLapsePorts,
} from '../../domain/membership/membership-checkout.js';
import {
  MembershipConflictError,
  MembershipNotFoundError,
  MembershipValidationError,
} from '../../domain/membership/membership-errors.js';
import { MEMBERSHIP_BENEFITS } from '../../domain/membership/membership-defaults.js';
import {
  toMembershipPlanDto,
  toMembershipPlanRevisionDto,
} from '../../domain/membership/membership-http-serialize.js';
import type { MembershipService } from '../../domain/membership/membership-service.js';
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

export interface MembershipDependencies {
  authenticate: AuthenticateOptions;
  membership: MembershipService;
  /** Ports for the commercial lapse job (MEM-05b). */
  lapse: MembershipLapsePorts;
  now?: () => Date;
}

const uuidSchema = z.string().uuid();

function pathId(raw: string | string[] | undefined): string {
  const value = typeof raw === 'string' ? raw : raw?.[0];
  const parsed = uuidSchema.safeParse(value);
  // Unknown/malformed ids are indistinguishable from missing ones.
  if (!parsed.success) throw new NotFoundError('Membership plan not found.');
  return parsed.data;
}

/** Plan mutations: SUPER_ADMIN + DIRECTOR only (#65). */
function assertCanMutate(user: SessionUser): void {
  if (user.role !== 'SUPER_ADMIN' && user.role !== 'DIRECTOR') {
    throw new ForbiddenError();
  }
}

/** Staff read of the full catalog (incl. inactive): no TEACHER / STUDENT. */
function assertCanReadAll(user: SessionUser): void {
  if (
    user.role !== 'SUPER_ADMIN' &&
    user.role !== 'DIRECTOR' &&
    user.role !== 'ADMINISTRATIVE'
  ) {
    throw new ForbiddenError();
  }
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
  throw error;
}

export function createMembershipRouter({
  authenticate: authOptions,
  membership,
  lapse,
  now = () => new Date(),
}: MembershipDependencies): Router {
  const router = Router();

  // Any authenticated user: active plans only, sorted.
  router.get('/membership/catalog', authenticate(authOptions), (_req, res, next) => {
    void (async () => {
      try {
        const plans = await membership.listActiveCatalog();
        const body: MembershipCatalogResponse = {
          plans: plans.map(toMembershipPlanDto),
          benefits: [...MEMBERSHIP_BENEFITS],
        };
        membershipCatalogResponseSchema.parse(body);
        res.status(200).json(body);
      } catch (error) {
        mapMembershipError(error);
      }
    })().catch(next);
  });

  router.get('/membership/plans', authenticate(authOptions), (req, res, next) => {
    void (async () => {
      try {
        assertCanReadAll(req.user!);
        const plans = await membership.listAll();
        const body: MembershipPlanListResponse = {
          plans: plans.map(toMembershipPlanDto),
        };
        membershipPlanListResponseSchema.parse(body);
        res.status(200).json(body);
      } catch (error) {
        mapMembershipError(error);
      }
    })().catch(next);
  });

  router.post('/membership/plans', authenticate(authOptions), (req, res, next) => {
    void (async () => {
      try {
        assertCanMutate(req.user!);
        const parsed = createMembershipPlanRequestSchema.safeParse(req.body);
        if (!parsed.success) {
          throw new BadRequestError('Invalid membership plan payload.');
        }
        const { amountMinor, monthlyEquivalentMinor, ...rest } = parsed.data;
        const plan = await membership.create(
          {
            ...rest,
            amountMinor: parseMoneyMinor(amountMinor),
            monthlyEquivalentMinor:
              monthlyEquivalentMinor === undefined ||
              monthlyEquivalentMinor === null
                ? null
                : parseMoneyMinor(monthlyEquivalentMinor),
          },
          req.user!.id,
        );
        const body: MembershipPlanResponse = { plan: toMembershipPlanDto(plan) };
        membershipPlanResponseSchema.parse(body);
        res.status(201).json(body);
      } catch (error) {
        mapMembershipError(error);
      }
    })().catch(next);
  });

  // MEM-05b: manual/ops trigger for the commercial lapse. Idempotent. A
  // scheduled job (cron / GitHub Action / platform scheduler) can call this in
  // production with a SUPER_ADMIN/DIRECTOR session until a native job exists.
  router.post(
    '/membership/subscriptions/lapse-expired',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertCanMutate(req.user!);
          const result = await lapseExpiredMemberships(lapse, now());
          const body: LapseExpiredMembershipsResponse = result;
          lapseExpiredMembershipsResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          mapMembershipError(error);
        }
      })().catch(next);
    },
  );

  // Registered before `/:id` so "reorder" is never parsed as an id.
  router.patch(
    '/membership/plans/reorder',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertCanMutate(req.user!);
          const parsed = reorderMembershipPlansRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError('orderedIds must be a list of plan ids.');
          }
          const plans = await membership.reorder(parsed.data.orderedIds);
          const body: MembershipPlanListResponse = {
            plans: plans.map(toMembershipPlanDto),
          };
          membershipPlanListResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          mapMembershipError(error);
        }
      })().catch(next);
    },
  );

  router.get(
    '/membership/plans/:id',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertCanReadAll(req.user!);
          const plan = await membership.getById(pathId(req.params['id']));
          const body: MembershipPlanResponse = {
            plan: toMembershipPlanDto(plan),
          };
          membershipPlanResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          mapMembershipError(error);
        }
      })().catch(next);
    },
  );

  // MEM-06: read-only audit. There is deliberately no write route for history.
  router.get(
    '/membership/plans/:id/history',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertCanMutate(req.user!);
          const revisions = await membership.listHistory(
            pathId(req.params['id']),
          );
          const body: MembershipPlanHistoryResponse = {
            revisions: revisions.map(toMembershipPlanRevisionDto),
          };
          membershipPlanHistoryResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          mapMembershipError(error);
        }
      })().catch(next);
    },
  );

  router.patch(
    '/membership/plans/:id',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertCanMutate(req.user!);
          const id = pathId(req.params['id']);
          const parsed = updateMembershipPlanRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError('Invalid membership plan update payload.');
          }
          const { amountMinor, monthlyEquivalentMinor, ...rest } = parsed.data;
          const plan = await membership.update(
            id,
            {
              ...rest,
              ...(amountMinor !== undefined
                ? { amountMinor: parseMoneyMinor(amountMinor) }
                : {}),
              ...(monthlyEquivalentMinor !== undefined
                ? {
                    monthlyEquivalentMinor:
                      monthlyEquivalentMinor === null
                        ? null
                        : parseMoneyMinor(monthlyEquivalentMinor),
                  }
                : {}),
            },
            req.user!.id,
          );
          const body: MembershipPlanResponse = {
            plan: toMembershipPlanDto(plan),
          };
          membershipPlanResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          mapMembershipError(error);
        }
      })().catch(next);
    },
  );

  for (const action of ['activate', 'deactivate'] as const) {
    router.post(
      `/membership/plans/:id/${action}`,
      authenticate(authOptions),
      (req, res, next) => {
        void (async () => {
          try {
            assertCanMutate(req.user!);
            const id = pathId(req.params['id']);
            const plan =
              action === 'activate'
                ? await membership.activate(id)
                : await membership.deactivate(id);
            const body: MembershipPlanResponse = {
              plan: toMembershipPlanDto(plan),
            };
            membershipPlanResponseSchema.parse(body);
            res.status(200).json(body);
          } catch (error) {
            mapMembershipError(error);
          }
        })().catch(next);
      },
    );
  }

  return router;
}
