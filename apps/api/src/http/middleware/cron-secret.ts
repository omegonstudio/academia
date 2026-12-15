import { createHash, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors.js';

export const CRON_SECRET_HEADER = 'x-cron-secret';

/** Minimum length enforced by env validation when the secret is configured. */
export const CRON_SECRET_MIN_LENGTH = 32;

/**
 * Constant-time comparison. Both sides are hashed first so the comparison
 * length never depends on (or leaks) the length of the configured secret.
 */
export function cronSecretMatches(provided: string, expected: string): boolean {
  const a = createHash('sha256').update(provided).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

/**
 * Scheduler auth for a single route (e.g. GitHub Action → lapse-expired).
 *
 * - No `x-cron-secret` header: calls `next()` so the regular session +
 *   role chain applies unchanged.
 * - Header present and secret not configured (unset/empty): 403. The header is
 *   never matched against an empty secret.
 * - Header present but wrong/empty: 401.
 * - Header valid: `req.cronAuthenticated = true`; the session chain is skipped.
 *
 * The secret is never logged or echoed in errors.
 */
export function cronSecretGate(configuredSecret: string | undefined): RequestHandler {
  const secret = configuredSecret ?? '';
  return (req, _res, next) => {
    const header = req.headers[CRON_SECRET_HEADER];
    if (header === undefined) {
      next();
      return;
    }

    if (secret.length === 0) {
      next(new ForbiddenError('Scheduled access is not enabled.'));
      return;
    }

    const provided = Array.isArray(header) ? header[0] : header;
    if (!provided || !cronSecretMatches(provided, secret)) {
      next(new UnauthorizedError('Invalid scheduler credentials.'));
      return;
    }

    req.cronAuthenticated = true;
    next();
  };
}

/**
 * Wraps the session chain: skipped when `cronSecretGate` already authenticated
 * the request. Keeps the session path (authenticate + role) untouched.
 */
export function unlessCronAuthenticated(handler: RequestHandler): RequestHandler {
  return (req, res, next) => {
    if (req.cronAuthenticated) {
      next();
      return;
    }
    handler(req, res, next);
  };
}
