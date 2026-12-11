import {
  accountInvitationAcceptRequestSchema,
  accountInvitationAcceptResponseSchema,
  accountInvitationResendRequestSchema,
  accountInvitationResendResponseSchema,
  DEFAULT_ACADEMY_TIMEZONE,
  loginRequestSchema,
  passwordChangeRequestSchema,
  passwordChangeResponseSchema,
  passwordForgotRequestSchema,
  passwordForgotResponseSchema,
  passwordResetRequestSchema,
  passwordResetResponseSchema,
  updateTimezoneRequestSchema,
  type SessionResponse,
} from '@academia/shared';
import { Router } from 'express';
import type { PermissionGrantStore } from '../../domain/authorization/has-permission.js';
import { hasPermission } from '../../domain/authorization/has-permission.js';
import type { AccountInvitationService } from '../../domain/identity/account-invitation-service.js';
import type { AuthService } from '../../domain/identity/auth-service.js';
import type { ChangePasswordService } from '../../domain/identity/change-password-service.js';
import type { PasswordResetService } from '../../domain/identity/password-reset-service.js';
import type { SessionCodec } from '../../domain/identity/session.js';
import type { UserRepository } from '../../domain/identity/user-repository.js';
import { serializeCookie } from '../../lib/cookies.js';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../errors.js';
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
  /** S10-AUTH-02 — optional in tests that only exercise login. */
  accountInvitations?: AccountInvitationService;
  /** S10-AUTH-03 — optional in tests that only exercise login. */
  changePassword?: ChangePasswordService;
  users?: UserRepository;
  permissionGrants?: PermissionGrantStore;
  /** Academy IANA fallback exposed on login /auth/me (S10-TZ-01). */
  academyTimezone?: string;
}

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;
const FORGOT_WINDOW_MS = 15 * 60 * 1000;
const FORGOT_MAX_ATTEMPTS = 5;
const RESET_WINDOW_MS = 15 * 60 * 1000;
const RESET_MAX_ATTEMPTS = 10;
const ACCEPT_WINDOW_MS = 15 * 60 * 1000;
const ACCEPT_MAX_ATTEMPTS = 10;
const CHANGE_WINDOW_MS = 15 * 60 * 1000;
const CHANGE_MAX_ATTEMPTS = 10;

/**
 * Session endpoints + password recovery (S10-AUTH-01) + activation invites
 * (S10-AUTH-02) + authenticated password change (S10-AUTH-03) + timezone
 * preference (S10-TZ-01).
 *
 * The session lives in an HttpOnly cookie so the token is unreachable from
 * JavaScript. The client is never given the token to store itself.
 */
export function createAuthRouter({
  authService,
  sessionCodec,
  cookie,
  passwordReset,
  accountInvitations,
  changePassword,
  users,
  permissionGrants,
  academyTimezone = DEFAULT_ACADEMY_TIMEZONE,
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

          const body: SessionResponse = { user, academyTimezone };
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
      const body: SessionResponse = { user: req.user!, academyTimezone };
      res.status(200).json(body);
    },
  );

  router.patch(
    '/auth/me/timezone',
    authenticate({ authService, sessionCodec, cookieName: cookie.name }),
    (req, res, next) => {
      void (async () => {
        try {
          if (!users) {
            throw new BadRequestError('Timezone updates are not available.');
          }
          const parsed = updateTimezoneRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              'A valid IANA timezone (or null to clear) is required.',
            );
          }

          await users.updateTimezone(req.user!.id, parsed.data.timezone);
          const refreshed = await authService.loadActiveUser(req.user!.id);
          if (!refreshed) {
            throw new UnauthorizedError('Invalid session.');
          }

          const body: SessionResponse = {
            user: refreshed,
            academyTimezone,
          };
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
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

  router.post(
    '/auth/password/change',
    authenticate({ authService, sessionCodec, cookieName: cookie.name }),
    rateLimit({ windowMs: CHANGE_WINDOW_MS, maxAttempts: CHANGE_MAX_ATTEMPTS }),
    (req, res, next) => {
      void (async () => {
        try {
          if (!changePassword) {
            throw new BadRequestError('Password change is not available.');
          }
          const parsed = passwordChangeRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              'Current password and a new password (min 12 characters) are required.',
            );
          }

          const outcome = await changePassword.changePassword(
            req.user!.id,
            parsed.data.currentPassword,
            parsed.data.newPassword,
          );

          if (outcome === 'invalid_current') {
            throw new BadRequestError('The current password is incorrect.');
          }
          if (outcome === 'same_password') {
            throw new BadRequestError(
              'The new password must be different from the current one.',
            );
          }
          if (outcome !== 'ok') {
            throw new UnauthorizedError('Invalid session.');
          }

          // Keep the caller's cookie valid (stateless JWT; no session store).
          res
            .status(200)
            .json(passwordChangeResponseSchema.parse({ ok: true }));
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.post(
    '/auth/invitations/accept',
    rateLimit({ windowMs: ACCEPT_WINDOW_MS, maxAttempts: ACCEPT_MAX_ATTEMPTS }),
    (req, res, next) => {
      void (async () => {
        try {
          if (!accountInvitations) {
            throw new BadRequestError('Account activation is not available.');
          }
          const parsed = accountInvitationAcceptRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError(
              'A valid token and password (min 12 characters) are required.',
            );
          }

          const outcome = await accountInvitations.acceptInvite(
            parsed.data.token,
            parsed.data.password,
          );

          if (outcome !== 'ok') {
            throw new BadRequestError(
              'This activation link is invalid or has expired. Request a new one.',
            );
          }

          res
            .status(200)
            .json(accountInvitationAcceptResponseSchema.parse({ ok: true }));
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.post(
    '/auth/invitations/resend',
    authenticate({ authService, sessionCodec, cookieName: cookie.name }),
    (req, res, next) => {
      void (async () => {
        try {
          if (!accountInvitations || !users || !permissionGrants) {
            throw new BadRequestError('Account activation is not available.');
          }
          const parsed = accountInvitationResendRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError('A valid userId is required.');
          }

          const actor = req.user!;
          const canResend =
            (await hasPermission(
              permissionGrants,
              actor.role,
              'students',
              'create',
            )) ||
            (await hasPermission(
              permissionGrants,
              actor.role,
              'teachers',
              'create',
            )) ||
            (await hasPermission(permissionGrants, actor.role, 'users', 'create'));
          if (!canResend) {
            throw new ForbiddenError(
              'You do not have permission to resend invitations.',
            );
          }

          const target = await users.findById(parsed.data.userId);
          if (!target) {
            throw new NotFoundError('User not found.');
          }
          if (target.isActive) {
            throw new BadRequestError('That account is already active.');
          }
          if (target.role !== 'STUDENT' && target.role !== 'TEACHER') {
            throw new BadRequestError(
              'Invitations are only supported for students and teachers.',
            );
          }

          const roleLabel =
            target.role === 'TEACHER' ? 'docente' : 'estudiante';
          await accountInvitations.issueInvite({
            userId: target.id,
            email: target.email,
            displayName: target.name?.trim() || target.email,
            roleLabel,
          });

          res
            .status(200)
            .json(accountInvitationResendResponseSchema.parse({ ok: true }));
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  return router;
}
