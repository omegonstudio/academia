import {
  blabla2goOfferResponseSchema,
  parseMoneyMinor,
  publicBlabla2goOfferResponseSchema,
  updateBlabla2goOfferRequestSchema,
  type Blabla2goOfferResponse,
  type PublicBlabla2goOfferResponse,
  type SessionUser,
} from '@academia/shared';
import { Router } from 'express';
import {
  toBlabla2goOfferDto,
  toPublicBlabla2goOfferDto,
} from '../../domain/blabla2go/blabla2go-http-serialize.js';
import type { Blabla2GoService } from '../../domain/blabla2go/blabla2go-service.js';
import type { Blabla2GoOfferPatch } from '../../domain/blabla2go/blabla2go-types.js';
import { BadRequestError, ForbiddenError } from '../errors.js';
import {
  authenticate,
  type AuthenticateOptions,
} from '../middleware/authenticate.js';

export interface Blabla2GoDependencies {
  authenticate: AuthenticateOptions;
  blabla2go: Blabla2GoService;
}

/** Edits: SUPER_ADMIN + DIRECTOR only (same boundary as membership plans). */
function assertCanMutate(user: SessionUser): void {
  if (user.role !== 'SUPER_ADMIN' && user.role !== 'DIRECTOR') {
    throw new ForbiddenError();
  }
}

/** Staff read: no TEACHER / STUDENT. */
function assertCanRead(user: SessionUser): void {
  if (
    user.role !== 'SUPER_ADMIN' &&
    user.role !== 'DIRECTOR' &&
    user.role !== 'ADMINISTRATIVE'
  ) {
    throw new ForbiddenError();
  }
}

export function createBlabla2GoRouter({
  authenticate: authOptions,
  blabla2go,
}: Blabla2GoDependencies): Router {
  const router = Router();

  // Public landing content: no auth, no actor data, short shared cache.
  router.get('/public/blabla2go', (_req, res, next) => {
    void (async () => {
      const record = await blabla2go.getOrCreateDefaults();
      const body: PublicBlabla2goOfferResponse = {
        offer: toPublicBlabla2goOfferDto(record),
      };
      publicBlabla2goOfferResponseSchema.parse(body);
      res.setHeader('Cache-Control', 'public, max-age=30');
      res.status(200).json(body);
    })().catch(next);
  });

  router.get('/blabla2go/offer', authenticate(authOptions), (req, res, next) => {
    void (async () => {
      assertCanRead(req.user!);
      const record = await blabla2go.getOrCreateDefaults();
      const body: Blabla2goOfferResponse = { offer: toBlabla2goOfferDto(record) };
      blabla2goOfferResponseSchema.parse(body);
      res.status(200).json(body);
    })().catch(next);
  });

  router.patch(
    '/blabla2go/offer',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        assertCanMutate(req.user!);
        const parsed = updateBlabla2goOfferRequestSchema.safeParse(req.body);
        if (!parsed.success) {
          throw new BadRequestError('Invalid Blabla2Go offer payload.');
        }
        const { priceAmountMinor, ...rest } = parsed.data;
        const patch: Blabla2GoOfferPatch = {
          ...rest,
          ...(priceAmountMinor !== undefined
            ? { priceAmountMinor: parseMoneyMinor(priceAmountMinor) }
            : {}),
        };
        const record = await blabla2go.update(patch, req.user!.id);
        const body: Blabla2goOfferResponse = {
          offer: toBlabla2goOfferDto(record),
        };
        blabla2goOfferResponseSchema.parse(body);
        res.status(200).json(body);
      })().catch(next);
    },
  );

  return router;
}
