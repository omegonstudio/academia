import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { verifyPassword } from '../../lib/password.js';
import type { NotifyInput } from '../notifications/notification-types.js';
import { createInMemoryAccountInvitationStore } from './in-memory-account-invitation-store.js';
import {
  ACCOUNT_INVITATION_TTL_MS,
  createAccountInvitationService,
} from './account-invitation-service.js';
import { createInMemoryUserRepository } from '../../test/in-memory-user-repository.js';
import { hashPassword } from '../../lib/password.js';

const NEXT = 'activation-password-99';

function tokenHash(raw: string): string {
  return createHash('sha256').update(raw, 'utf8').digest('hex');
}

describe('account-invitation-service', () => {
  it('issues an activation URL and activates the user once', async () => {
    const users = createInMemoryUserRepository();
    users.seed({
      id: 'u1',
      email: 'nuevo@academia.test',
      name: 'Nuevo',
      role: 'STUDENT',
      isActive: false,
      passwordHash: await hashPassword('placeholder-password-12'),
    });
    const tokens = createInMemoryAccountInvitationStore();
    const notify = vi.fn(async (_input: NotifyInput) => ({
      id: 'n1',
      userId: 'u1',
      type: 'ACCOUNT_ACTIVATION_INVITED' as const,
      title: 't',
      body: 'b',
      payload: null as Record<string, unknown> | null,
      readAt: null as Date | null,
      createdAt: new Date(),
    }));
    const service = createAccountInvitationService({
      users,
      tokens,
      notifications: { notify, notifyMany: vi.fn() },
      appPublicUrl: 'https://example.test',
    });

    await service.issueInvite({
      userId: 'u1',
      email: 'nuevo@academia.test',
      displayName: 'Nuevo',
      roleLabel: 'estudiante',
    });
    expect(tokens.all()).toHaveLength(1);
    expect(notify).toHaveBeenCalledOnce();
    const activateUrl = String(
      notify.mock.calls[0]?.[0]?.templateVars?.activateUrl ?? '',
    );
    expect(activateUrl).toMatch(
      /^https:\/\/example\.test\/activar-cuenta\?token=/,
    );
    const raw = new URL(activateUrl).searchParams.get('token');
    expect(raw).toBeTruthy();
    expect(tokens.all()[0]?.tokenHash).toBe(tokenHash(raw!));

    await expect(service.acceptInvite(raw!, NEXT)).resolves.toBe('ok');
    const user = users.getByIdSync('u1')!;
    expect(user.isActive).toBe(true);
    expect(await verifyPassword(NEXT, user.passwordHash)).toBe(true);
    expect(tokens.all()[0]?.usedAt).not.toBeNull();

    await expect(service.acceptInvite(raw!, 'another-password-12')).resolves.toBe(
      'invalid_token',
    );
  });

  it('rejects expired invitations', async () => {
    const users = createInMemoryUserRepository();
    users.seed({
      id: 'u1',
      email: 'a@academia.test',
      name: null,
      role: 'TEACHER',
      isActive: false,
      passwordHash: await hashPassword('placeholder-password-12'),
    });
    const tokens = createInMemoryAccountInvitationStore();
    let nowMs = Date.UTC(2026, 0, 1, 12, 0, 0);
    const service = createAccountInvitationService({
      users,
      tokens,
      appPublicUrl: 'https://example.test',
      now: () => new Date(nowMs),
    });

    await service.issueInvite({
      userId: 'u1',
      email: 'a@academia.test',
      displayName: 'a@academia.test',
      roleLabel: 'docente',
    });
    nowMs += ACCOUNT_INVITATION_TTL_MS + 1;
    const raw = 'expired-invite-token-abcdefghijklmnopqrstuvwxyz';
    await tokens.invalidateUnusedForUser('u1', new Date(nowMs));
    await tokens.create({
      userId: 'u1',
      tokenHash: tokenHash(raw),
      expiresAt: new Date(nowMs - 1),
    });
    await expect(service.acceptInvite(raw, NEXT)).resolves.toBe('invalid_token');
  });
});
