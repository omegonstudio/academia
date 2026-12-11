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
import type { InMemoryPasswordResetStore } from '../../domain/identity/in-memory-password-reset-store.js';

const EMAIL = 'directora@academia.test';
const PASSWORD = 'a-strong-enough-password';
const NEXT = 'brand-new-password-99';

describe('password recovery HTTP (S10-AUTH-01)', () => {
  let app: Awaited<ReturnType<typeof buildTestApp>>['app'];
  let users: InMemoryUserRepository;
  let passwordResetTokens: InMemoryPasswordResetStore;

  beforeEach(async () => {
    const context = await buildTestApp();
    app = context.app;
    users = context.users;
    passwordResetTokens = context.passwordResetTokens;
    await seedUser(users, { password: PASSWORD });
  });

  it('returns the same 200 for known and unknown emails', async () => {
    const known = await request(app)
      .post('/auth/password/forgot')
      .send({ email: EMAIL });
    const unknown = await request(app)
      .post('/auth/password/forgot')
      .send({ email: 'missing@academia.test' });

    expect(known.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(known.body).toEqual({ ok: true });
    expect(unknown.body).toEqual({ ok: true });
    expect(passwordResetTokens.all()).toHaveLength(1);
  });

  it('resets the password with a valid token and rejects reuse', async () => {
    await request(app).post('/auth/password/forgot').send({ email: EMAIL });
    const row = passwordResetTokens.all()[0]!;
    // Tests cannot read the raw token from email; mint a controllable one.
    await passwordResetTokens.invalidateUnusedForUser('user-1', new Date());
    const raw = 'test-reset-token-abcdefghijklmnopqrstuvwxyz12';
    await passwordResetTokens.create({
      userId: 'user-1',
      tokenHash: createHash('sha256').update(raw, 'utf8').digest('hex'),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });
    void row;

    const reset = await request(app)
      .post('/auth/password/reset')
      .send({ token: raw, password: NEXT });
    expect(reset.status).toBe(200);
    expect(reset.body).toEqual({ ok: true });

    const user = users.getByIdSync('user-1')!;
    expect(await verifyPassword(NEXT, user.passwordHash)).toBe(true);

    const reuse = await request(app)
      .post('/auth/password/reset')
      .send({ token: raw, password: 'yet-another-password-1' });
    expect(reuse.status).toBe(400);

    const loginOld = await request(app)
      .post('/auth/login')
      .send({ email: EMAIL, password: PASSWORD });
    expect(loginOld.status).toBe(401);

    const loginNew = await request(app)
      .post('/auth/login')
      .send({ email: EMAIL, password: NEXT });
    expect(loginNew.status).toBe(200);
    expect(
      cookieFrom(loginNew.headers['set-cookie'], SESSION_COOKIE),
    ).toBeTruthy();
  });

  it('rejects expired tokens with a generic 400', async () => {
    const raw = 'expired-reset-token-abcdefghijklmnopqrstuvwxyz';
    await passwordResetTokens.create({
      userId: 'user-1',
      tokenHash: createHash('sha256').update(raw, 'utf8').digest('hex'),
      expiresAt: new Date(Date.now() - 1000),
    });

    const response = await request(app)
      .post('/auth/password/reset')
      .send({ token: raw, password: NEXT });
    expect(response.status).toBe(400);
  });

  it('throttles repeated forgot requests from one address', async () => {
    for (let i = 0; i < 5; i += 1) {
      const response = await request(app)
        .post('/auth/password/forgot')
        .send({ email: EMAIL });
      expect(response.status).toBe(200);
    }
    const blocked = await request(app)
      .post('/auth/password/forgot')
      .send({ email: EMAIL });
    expect(blocked.status).toBe(429);
  });
});
