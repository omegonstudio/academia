import {
  loginRequestSchema,
  passwordForgotRequestSchema,
  passwordForgotResponseSchema,
  passwordResetRequestSchema,
  passwordResetResponseSchema,
  type SessionResponse,
} from '@academia/shared';
import { Router } from 'express';
import type { AuthService } from '../../domain/identity/auth-service.js';
import type { PasswordResetService } from '../../domain/identity/password-reset-service.js';
import type { SessionCodec } from '../../domain/identity/session.js';
import { serializeCookie } from '../../lib/cookies.js';
import { BadRequestError, UnauthorizedError } from '../errors.js';
import { authenticate } from '../middleware/authenticate.js';
import { rateLimit } from '../middleware/rate-limit.js';

export interface SessionCookieSettings {
  name: string;
  /** Set only over HTTPS; disabled in local development. */
  secure: boolean;
  ttlSeconds: number;
}

export interface AuthDependencies {
  authService: AuthService;
  sessionCodec: SessionCodec;
  cookie: SessionCookieSettings;
  /** S10-AUTH-01 — optional in tests that only exercise login. */
  passwordReset?: PasswordResetService;
}

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;
const FORGOT_WINDOW_MS = 15 * 60 * 1000;
const FORGOT_MAX_ATTEMPTS = 5;
const RESET_WINDOW_MS = 15 * 60 * 1000;
const RESET_MAX_ATTEMPTS = 10;

/**
 * Session endpoints + password recovery (S10-AUTH-01).
 *
 * The session lives in an HttpOnly cookie so the token is unreachable from
 * JavaScript. The client is never given the token to store itself.
 */
export function createAuthRouter({
  authService,
  sessionCodec,
  cookie,
  passwordReset,
}: AuthDependencies): Router {
  const router = Router();

  router.post(
    '/auth/login',
    rateLimit({ windowMs: LOGIN_WINDOW_MS, maxAttempts: LOGIN_MAX_ATTEMPTS }),
    (req, res, next) => {
      void (async () => {
        try {
          const parsed = loginRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError('A valid email and password are required.');
          }

          const user = await authService.authenticate(
            parsed.data.email,
            parsed.data.password,
          );

          // One message for every failure mode: wrong password, unknown email
          // and deactivated account are indistinguishable to the caller.
          if (!user) {
            throw new UnauthorizedError('Invalid email or password.');
          }

          const token = await sessionCodec.issue({
            userId: user.id,
            role: user.role,
          });

          res.setHeader(
            'Set-Cookie',
            serializeCookie(cookie.name, token, {
              maxAgeSeconds: cookie.ttlSeconds,
              secure: cookie.secure,
              httpOnly: true,
              sameSite: 'Lax',
            }),
          );

          const body: SessionResponse = { user };
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.post('/auth/logout', (_req, res) => {
    res.setHeader(
      'Set-Cookie',
      serializeCookie(cookie.name, '', {
        maxAgeSeconds: 0,
        secure: cookie.secure,
        httpOnly: true,
        sameSite: 'Lax',
      }),
    );

    res.status(204).end();
  });

  router.get(
    '/auth/me',
    authenticate({ authService, sessionCodec, cookieName: cookie.name }),
    (req, res) => {
      // `authenticate` guarantees req.user is present.
      const body: SessionResponse = { user: req.user! };
      res.status(200).json(body);
    },
  );

  router.post(
    '/auth/password/forgot',
    rateLimit({ windowMs: FORGOT_WINDOW_MS, maxAttempts: FORGOT_MAX_ATTEMPTS }),
    (req, res, next) => {
      void (async () => {
        try {
          if (!passwordReset) {
            throw new BadRequestError('Password recovery is not available.');
          }
          const parsed = passwordForgotRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError('A valid email is required.');
          }

          await passwordReset.requestReset(parsed.data.email);

          // Anti-enumeration: identical body whether or not the user exists.
          res.status(200).json(passwordForgotResponseSchema.parse({ ok: true }));
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.post(
    '/auth/password/reset',
    rateLimit({ windowMs: RESET_WINDOW_MS, maxAttempts: RESET_MAX_ATTEMPTS }),
    (req, res, next) => {
      void (async () => {
        try {
          if (!passwordReset) {
            throw new BadRequestError('Password recovery is not available.');
          }
          const parsed = passwordResetRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              'A valid token and password (min 12 characters) are required.',
            );
          }

          const outcome = await passwordReset.resetWithToken(
            parsed.data.token,
            parsed.data.password,
          );

          if (outcome !== 'ok') {
            throw new BadRequestError(
              'This reset link is invalid or has expired. Request a new one.',
            );
          }

          res.status(200).json(passwordResetResponseSchema.parse({ ok: true }));
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  return router;
}
