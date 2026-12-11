import { createHash, randomBytes } from 'node:crypto';
import { hashPassword } from '../../lib/password.js';
import type { NotificationPublisher } from '../notifications/notification-types.js';
import { notifyPasswordResetRequested } from '../notifications/notification-hooks.js';
import type { PasswordResetStore } from './password-reset-store.js';
import type { UserRepository } from './user-repository.js';
import { normalizeEmail } from './user-repository.js';

/** Default token lifetime (S10-AUTH-01). */
export const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;

export type PasswordResetOutcome = 'ok' | 'invalid_token' | 'inactive_user';

export interface PasswordResetService {
  /**
   * Always completes without revealing whether the email is registered.
   * Sends email only for an active matching account.
   */
  requestReset(email: string): Promise<void>;
  /**
   * Consumes a single-use token and sets a new password hash.
   * Invalidates all other unused tokens for that user.
   */
  resetWithToken(
    token: string,
    newPassword: string,
  ): Promise<PasswordResetOutcome>;
}

function hashToken(rawToken: string): string {
  return createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

function issueRawToken(): string {
  return randomBytes(32).toString('base64url');
}

export function createPasswordResetService(options: {
  users: UserRepository;
  tokens: PasswordResetStore;
  notifications?: NotificationPublisher;
  appPublicUrl: string;
  ttlMs?: number;
  now?: () => Date;
}): PasswordResetService {
  const {
    users,
    tokens,
    notifications,
    appPublicUrl,
    ttlMs = PASSWORD_RESET_TTL_MS,
    now = () => new Date(),
  } = options;

  return {
    async requestReset(email) {
      const normalized = normalizeEmail(email);
      const user = await users.findByEmail(normalized);
      if (!user || !user.isActive) {
        return;
      }

      const at = now();
      await tokens.invalidateUnusedForUser(user.id, at);

      const rawToken = issueRawToken();
      const expiresAt = new Date(at.getTime() + ttlMs);
      await tokens.create({
        userId: user.id,
        tokenHash: hashToken(rawToken),
        expiresAt,
      });

      const resetPath = `/restablecer-contrasena?token=${encodeURIComponent(rawToken)}`;
      const resetUrl = `${appPublicUrl.replace(/\/$/, '')}${resetPath}`;

      await notifyPasswordResetRequested(notifications, {
        userId: user.id,
        email: user.email,
        displayName: user.name?.trim() || user.email,
        resetUrl,
        expiresAtIso: expiresAt.toISOString(),
      });
    },

    async resetWithToken(token, newPassword) {
      const record = await tokens.findByTokenHash(hashToken(token.trim()));
      const at = now();

      if (!record || record.usedAt !== null || record.expiresAt.getTime() <= at.getTime()) {
        return 'invalid_token';
      }

      const user = await users.findById(record.userId);
      if (!user || !user.isActive) {
        return 'inactive_user';
      }

      const passwordHash = await hashPassword(newPassword);
      await users.updatePasswordHash(user.id, passwordHash);
      await tokens.markUsed(record.id, at);
      await tokens.invalidateUnusedForUser(user.id, at);

      return 'ok';
    },
  };
}
