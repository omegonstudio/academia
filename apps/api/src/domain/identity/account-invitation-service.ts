import { createHash, randomBytes } from 'node:crypto';
import { hashPassword } from '../../lib/password.js';
import type { NotificationPublisher } from '../notifications/notification-types.js';
import { notifyAccountActivationInvited } from '../notifications/notification-hooks.js';
import type { AccountInvitationStore } from './account-invitation-store.js';
import type { UserRepository } from './user-repository.js';

/** Default invitation lifetime (S10-AUTH-02): 7 days. */
export const ACCOUNT_INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type AccountInvitationAcceptOutcome =
  | 'ok'
  | 'invalid_token'
  | 'already_active';

export interface AccountInvitationService {
  /**
   * Issues a single-use activation link for a pending (inactive) user and emails it.
   * Invalidates unused prior invitations for that user.
   */
  issueInvite(input: {
    userId: string;
    email: string;
    displayName: string;
    roleLabel: string;
  }): Promise<void>;
  /**
   * Consumes the invite token, sets the password, and activates the user.
   */
  acceptInvite(
    token: string,
    newPassword: string,
  ): Promise<AccountInvitationAcceptOutcome>;
}

function hashToken(rawToken: string): string {
  return createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

function issueRawToken(): string {
  return randomBytes(32).toString('base64url');
}

/** Unusable placeholder until the invitee sets their own password. */
export async function placeholderPasswordHash(): Promise<string> {
  return hashPassword(randomBytes(32).toString('base64url'));
}

export function createAccountInvitationService(options: {
  users: UserRepository;
  tokens: AccountInvitationStore;
  notifications?: NotificationPublisher;
  appPublicUrl: string;
  ttlMs?: number;
  now?: () => Date;
}): AccountInvitationService {
  const {
    users,
    tokens,
    notifications,
    appPublicUrl,
    ttlMs = ACCOUNT_INVITATION_TTL_MS,
    now = () => new Date(),
  } = options;

  return {
    async issueInvite(input) {
      const at = now();
      await tokens.invalidateUnusedForUser(input.userId, at);

      const rawToken = issueRawToken();
      const expiresAt = new Date(at.getTime() + ttlMs);
      await tokens.create({
        userId: input.userId,
        tokenHash: hashToken(rawToken),
        expiresAt,
      });

      const path = `/activar-cuenta?token=${encodeURIComponent(rawToken)}`;
      const activateUrl = `${appPublicUrl.replace(/\/$/, '')}${path}`;

      await notifyAccountActivationInvited(notifications, {
        userId: input.userId,
        email: input.email,
        displayName: input.displayName,
        roleLabel: input.roleLabel,
        activateUrl,
        expiresAtIso: expiresAt.toISOString(),
      });
    },

    async acceptInvite(token, newPassword) {
      const record = await tokens.findByTokenHash(hashToken(token.trim()));
      const at = now();

      if (
        !record ||
        record.usedAt !== null ||
        record.expiresAt.getTime() <= at.getTime()
      ) {
        return 'invalid_token';
      }

      const user = await users.findById(record.userId);
      if (!user) {
        return 'invalid_token';
      }
      if (user.isActive) {
        return 'already_active';
      }

      const passwordHash = await hashPassword(newPassword);
      await users.updatePasswordHash(user.id, passwordHash);
      await users.activateUser(user.id);
      await tokens.markUsed(record.id, at);
      await tokens.invalidateUnusedForUser(user.id, at);

      return 'ok';
    },
  };
}
