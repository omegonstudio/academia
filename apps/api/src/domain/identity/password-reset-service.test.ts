import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { verifyPassword } from '../../lib/password.js';
import type { NotifyInput } from '../notifications/notification-types.js';
import { createInMemoryPasswordResetStore } from './in-memory-password-reset-store.js';
import {
  createPasswordResetService,
  PASSWORD_RESET_TTL_MS,
} from './password-reset-service.js';
import { createInMemoryUserRepository } from '../../test/in-memory-user-repository.js';
import { hashPassword } from '../../lib/password.js';

const PASSWORD = 'original-password-12';
const NEXT = 'replacement-password-99';

function tokenHash(raw: string): string {
  return createHash('sha256').update(raw, 'utf8').digest('hex');
}

describe('password-reset-service', () => {
  it('does nothing visible for unknown emails (anti-enumeration)', async () => {
    const users = createInMemoryUserRepository();
    const tokens = createInMemoryPasswordResetStore();
    const notify = vi.fn();
    const service = createPasswordResetService({
      users,
      tokens,
      notifications: { notify, notifyMany: vi.fn() },
      appPublicUrl: 'https://example.test',
    });

    await expect(
      service.requestReset('nobody@example.test'),
    ).resolves.toBeUndefined();
    expect(tokens.all()).toHaveLength(0);
    expect(notify).not.toHaveBeenCalled();
  });

  it('issues a token, emails a reset URL, and resets the password once', async () => {
    const users = createInMemoryUserRepository();
    users.seed({
      id: 'u1',
      email: 'teacher@academia.test',
      name: 'Teacher',
      role: 'TEACHER',
      isActive: true,
      passwordHash: await hashPassword(PASSWORD),
    });
    const tokens = createInMemoryPasswordResetStore();
    const notify = vi.fn(async (_input: NotifyInput) => ({
      id: 'n1',
      userId: 'u1',
      type: 'PASSWORD_RESET_REQUESTED' as const,
      title: 't',
      body: 'b',
      payload: null as Record<string, unknown> | null,
      readAt: null as Date | null,
      createdAt: new Date(),
    }));
    const service = createPasswordResetService({
      users,
      tokens,
      notifications: { notify, notifyMany: vi.fn() },
      appPublicUrl: 'https://example.test',
    });

    await service.requestReset('Teacher@academia.test');
    expect(tokens.all()).toHaveLength(1);
    expect(notify).toHaveBeenCalledOnce();
    const notifyInput = notify.mock.calls[0]?.[0];
    const resetUrl = String(notifyInput?.templateVars?.resetUrl ?? '');
    expect(resetUrl).toMatch(
      /^https:\/\/example\.test\/restablecer-contrasena\?token=/,
    );
    const raw = new URL(resetUrl).searchParams.get('token');
    expect(raw).toBeTruthy();
    expect(tokens.all()[0]?.tokenHash).toBe(tokenHash(raw!));

    await expect(service.resetWithToken(raw!, NEXT)).resolves.toBe('ok');
    const user = users.getByIdSync('u1');
    expect(await verifyPassword(NEXT, user!.passwordHash)).toBe(true);
    expect(await verifyPassword(PASSWORD, user!.passwordHash)).toBe(false);
    expect(tokens.all()[0]?.usedAt).not.toBeNull();

    await expect(service.resetWithToken(raw!, 'another-password-12')).resolves.toBe(
      'invalid_token',
    );
  });

  it('invalidates prior unused tokens when requesting again', async () => {
    const users = createInMemoryUserRepository();
    users.seed({
      id: 'u1',
      email: 'a@academia.test',
      name: null,
      role: 'STUDENT',
      isActive: true,
      passwordHash: await hashPassword(PASSWORD),
    });
    const tokens = createInMemoryPasswordResetStore();
    const service = createPasswordResetService({
      users,
      tokens,
      appPublicUrl: 'https://example.test',
    });

    await service.requestReset('a@academia.test');
    const firstHash = tokens.all()[0]!.tokenHash;
    await service.requestReset('a@academia.test');
    const rows = tokens.all();
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.tokenHash === firstHash)?.usedAt).not.toBeNull();
    expect(rows.filter((r) => r.usedAt === null)).toHaveLength(1);
  });

  it('rejects expired tokens', async () => {
    const users = createInMemoryUserRepository();
    users.seed({
      id: 'u1',
      email: 'a@academia.test',
      name: null,
      role: 'STUDENT',
      isActive: true,
      passwordHash: await hashPassword(PASSWORD),
    });
    const tokens = createInMemoryPasswordResetStore();
    let nowMs = Date.UTC(2026, 0, 1, 12, 0, 0);
    const service = createPasswordResetService({
      users,
      tokens,
      appPublicUrl: 'https://example.test',
      now: () => new Date(nowMs),
    });

    await service.requestReset('a@academia.test');
    const raw = 'expired-token-value-abcdefghijklmnopqrstuvwxyz';
    // Replace store token with known raw by recreating — use service flow:
    // Grab hash from store and instead advance clock past TTL.
    nowMs += PASSWORD_RESET_TTL_MS + 1;
    const hash = tokens.all()[0]!.tokenHash;
    // We don't have raw; mark by creating a controllable token:
    await tokens.invalidateUnusedForUser('u1', new Date(nowMs));
    await tokens.create({
      userId: 'u1',
      tokenHash: tokenHash(raw),
      expiresAt: new Date(nowMs - 1),
    });
    void hash;
    await expect(service.resetWithToken(raw, NEXT)).resolves.toBe(
      'invalid_token',
    );
  });
});
