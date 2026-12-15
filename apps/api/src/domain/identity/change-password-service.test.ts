import { describe, expect, it, vi } from 'vitest';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { createInMemoryUserRepository } from '../../test/in-memory-user-repository.js';
import type { NotifyInput } from '../notifications/notification-types.js';
import { createChangePasswordService } from './change-password-service.js';

const CURRENT = 'current-password-12';
const NEXT = 'replacement-password-99';

describe('change-password-service', () => {
  it('rejects wrong current password without rotating', async () => {
    const users = createInMemoryUserRepository();
    users.seed({
      id: 'u1',
      email: 'teacher@academia.test',
      name: 'Teacher',
      role: 'TEACHER',
      isActive: true,
      passwordHash: await hashPassword(CURRENT),
    });
    const notify = vi.fn();
    const service = createChangePasswordService({
      users,
      notifications: { notify, notifyMany: vi.fn() },
    });

    await expect(
      service.changePassword('u1', 'wrong-password-12', NEXT),
    ).resolves.toBe('invalid_current');
    expect(await verifyPassword(CURRENT, users.getByIdSync('u1')!.passwordHash)).toBe(
      true,
    );
    expect(notify).not.toHaveBeenCalled();
  });

  it('rejects identical new password', async () => {
    const users = createInMemoryUserRepository();
    users.seed({
      id: 'u1',
      email: 'teacher@academia.test',
      name: 'Teacher',
      role: 'TEACHER',
      isActive: true,
      passwordHash: await hashPassword(CURRENT),
    });
    const service = createChangePasswordService({ users });

    await expect(
      service.changePassword('u1', CURRENT, CURRENT),
    ).resolves.toBe('same_password');
  });

  it('rotates the hash and notifies PASSWORD_CHANGED', async () => {
    const users = createInMemoryUserRepository();
    users.seed({
      id: 'u1',
      email: 'teacher@academia.test',
      name: 'Teacher',
      role: 'TEACHER',
      isActive: true,
      passwordHash: await hashPassword(CURRENT),
    });
    const notify = vi.fn(async (input: NotifyInput) => ({
      id: 'n1',
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      payload: input.payload ?? null,
      readAt: null as Date | null,
      createdAt: new Date(),
    }));
    const service = createChangePasswordService({
      users,
      notifications: { notify, notifyMany: vi.fn() },
    });

    await expect(service.changePassword('u1', CURRENT, NEXT)).resolves.toBe(
      'ok',
    );
    expect(await verifyPassword(NEXT, users.getByIdSync('u1')!.passwordHash)).toBe(
      true,
    );
    expect(notify).toHaveBeenCalledOnce();
    expect(notify.mock.calls[0]?.[0]?.type).toBe('PASSWORD_CHANGED');
  });

  it('rejects inactive users', async () => {
    const users = createInMemoryUserRepository();
    users.seed({
      id: 'u1',
      email: 'pending@academia.test',
      name: null,
      role: 'STUDENT',
      isActive: false,
      passwordHash: await hashPassword(CURRENT),
    });
    const service = createChangePasswordService({ users });

    await expect(
      service.changePassword('u1', CURRENT, NEXT),
    ).resolves.toBe('inactive_user');
  });
});
