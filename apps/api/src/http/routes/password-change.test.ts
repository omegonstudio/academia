import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { verifyPassword } from '../../lib/password.js';
import {
  buildTestApp,
  cookieFrom,
  seedUser,
  SESSION_COOKIE,
  type InMemoryUserRepository,
} from '../../test/build-test-app.js';

const EMAIL = 'directora@academia.test';
const PASSWORD = 'a-strong-enough-password';
const NEXT = 'brand-new-password-99';

describe('password change HTTP (S10-AUTH-03)', () => {
  let app: Awaited<ReturnType<typeof buildTestApp>>['app'];
  let users: InMemoryUserRepository;
  let cookie: string;

  beforeEach(async () => {
    const context = await buildTestApp();
    app = context.app;
    users = context.users;
    await seedUser(users, { password: PASSWORD });
    const login = await request(app)
      .post('/auth/login')
      .send({ email: EMAIL, password: PASSWORD });
    cookie = cookieFrom(login.headers['set-cookie'], SESSION_COOKIE)!;
  });

  it('requires authentication', async () => {
    const response = await request(app)
      .post('/auth/password/change')
      .send({ currentPassword: PASSWORD, newPassword: NEXT });
    expect(response.status).toBe(401);
  });

  it('rejects wrong current password', async () => {
    const response = await request(app)
      .post('/auth/password/change')
      .set('Cookie', cookie)
      .send({ currentPassword: 'not-the-current-1', newPassword: NEXT });
    expect(response.status).toBe(400);
    expect(
      await verifyPassword(PASSWORD, users.getByIdSync('user-1')!.passwordHash),
    ).toBe(true);
  });

  it('changes the password and keeps the session usable', async () => {
    const response = await request(app)
      .post('/auth/password/change')
      .set('Cookie', cookie)
      .send({ currentPassword: PASSWORD, newPassword: NEXT });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });

    const me = await request(app).get('/auth/me').set('Cookie', cookie);
    expect(me.status).toBe(200);

    const loginOld = await request(app)
      .post('/auth/login')
      .send({ email: EMAIL, password: PASSWORD });
    expect(loginOld.status).toBe(401);

    const loginNew = await request(app)
      .post('/auth/login')
      .send({ email: EMAIL, password: NEXT });
    expect(loginNew.status).toBe(200);
  });

  it('rejects a new password identical to the current one', async () => {
    const response = await request(app)
      .post('/auth/password/change')
      .set('Cookie', cookie)
      .send({ currentPassword: PASSWORD, newPassword: PASSWORD });
    expect(response.status).toBe(400);
  });
});
