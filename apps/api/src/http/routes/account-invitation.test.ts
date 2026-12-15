import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { verifyPassword } from '../../lib/password.js';
import {
  buildTestApp,
  cookieFrom,
  seedUser,
  SESSION_COOKIE,
  type InMemoryUserRepository,
} from '../../test/build-test-app.js';
import type { InMemoryAccountInvitationStore } from '../../domain/identity/in-memory-account-invitation-store.js';
import { hashPassword } from '../../lib/password.js';

const NEXT = 'activated-password-99';

describe('account activation HTTP (S10-AUTH-02)', () => {
  let app: Awaited<ReturnType<typeof buildTestApp>>['app'];
  let users: InMemoryUserRepository;
  let accountInvitationTokens: InMemoryAccountInvitationStore;

  beforeEach(async () => {
    const context = await buildTestApp();
    app = context.app;
    users = context.users;
    accountInvitationTokens = context.accountInvitationTokens;
  });

  it('accepts a valid invite, activates login, and rejects reuse', async () => {
    users.seed({
      id: 'invitee-1',
      email: 'invitee@academia.test',
      name: 'Invitee',
      role: 'STUDENT',
      isActive: false,
      passwordHash: await hashPassword('placeholder-password-12'),
    });
    const raw = 'test-invite-token-abcdefghijklmnopqrstuvwxyz12';
    await accountInvitationTokens.create({
      userId: 'invitee-1',
      tokenHash: createHash('sha256').update(raw, 'utf8').digest('hex'),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    const accept = await request(app)
      .post('/auth/invitations/accept')
      .send({ token: raw, password: NEXT });
    expect(accept.status).toBe(200);
    expect(accept.body).toEqual({ ok: true });

    const user = users.getByIdSync('invitee-1')!;
    expect(user.isActive).toBe(true);
    expect(await verifyPassword(NEXT, user.passwordHash)).toBe(true);

    const reuse = await request(app)
      .post('/auth/invitations/accept')
      .send({ token: raw, password: 'yet-another-password-1' });
    expect(reuse.status).toBe(400);

    const login = await request(app)
      .post('/auth/login')
      .send({ email: 'invitee@academia.test', password: NEXT });
    expect(login.status).toBe(200);
    expect(cookieFrom(login.headers['set-cookie'], SESSION_COOKIE)).toBeTruthy();
  });

  it('rejects expired invitations with a generic 400', async () => {
    users.seed({
      id: 'invitee-2',
      email: 'expired@academia.test',
      name: null,
      role: 'TEACHER',
      isActive: false,
      passwordHash: await hashPassword('placeholder-password-12'),
    });
    const raw = 'expired-invite-token-abcdefghijklmnopqrstuvwxyz';
    await accountInvitationTokens.create({
      userId: 'invitee-2',
      tokenHash: createHash('sha256').update(raw, 'utf8').digest('hex'),
      expiresAt: new Date(Date.now() - 1000),
    });

    const response = await request(app)
      .post('/auth/invitations/accept')
      .send({ token: raw, password: NEXT });
    expect(response.status).toBe(400);
  });

  it('allows director to resend an invite for a pending user', async () => {
    await seedUser(users, { password: 'director-password-12' });
    const pendingId = '11111111-1111-4111-8111-111111111113';
    users.seed({
      id: pendingId,
      email: 'pending@academia.test',
      name: 'Pending',
      role: 'STUDENT',
      isActive: false,
      passwordHash: await hashPassword('placeholder-password-12'),
    });

    const login = await request(app)
      .post('/auth/login')
      .send({ email: 'directora@academia.test', password: 'director-password-12' });
    const cookie = cookieFrom(login.headers['set-cookie'], SESSION_COOKIE)!;

    const resend = await request(app)
      .post('/auth/invitations/resend')
      .set('Cookie', cookie)
      .send({ userId: pendingId });
    expect(resend.status).toBe(200);
    expect(resend.body).toEqual({ ok: true });
    expect(accountInvitationTokens.all().length).toBeGreaterThanOrEqual(1);
  });
});
