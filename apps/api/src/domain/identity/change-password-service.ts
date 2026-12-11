import { hashPassword, verifyPassword } from '../../lib/password.js';
import type { NotificationPublisher } from '../notifications/notification-types.js';
import { notifyPasswordChanged } from '../notifications/notification-hooks.js';
import type { UserRepository } from './user-repository.js';

export type ChangePasswordOutcome =
  | 'ok'
  | 'invalid_current'
  | 'inactive_user'
  | 'same_password';

export interface ChangePasswordService {
  /**
   * Verifies the current password, rotates the hash, and sends a security email.
   * Keeps the caller's session cookie valid (no multi-device session store yet).
   */
  changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<ChangePasswordOutcome>;
}

export function createChangePasswordService(options: {
  users: UserRepository;
  notifications?: NotificationPublisher;
}): ChangePasswordService {
  const { users, notifications } = options;

  return {
    async changePassword(userId, currentPassword, newPassword) {
      const user = await users.findById(userId);
      if (!user || !user.isActive) {
        return 'inactive_user';
      }

      const matches = await verifyPassword(currentPassword, user.passwordHash);
      if (!matches) {
        return 'invalid_current';
      }

      if (currentPassword === newPassword) {
        return 'same_password';
      }

      const passwordHash = await hashPassword(newPassword);
      await users.updatePasswordHash(user.id, passwordHash);

      await notifyPasswordChanged(notifications, {
        userId: user.id,
        email: user.email,
        displayName: user.name?.trim() || user.email,
      });

      return 'ok';
    },
  };
}
