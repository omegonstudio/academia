import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_ACADEMY_TIMEZONE } from '@academia/shared';
import {
  buildTestApp,
  cookieFrom,
  seedUser,
  SESSION_COOKIE,
  type InMemoryUserRepository,
} from '../../test/build-test-app.js';

const EMAIL = 'directora@academia.test';
const PASSWORD = 'a-strong-enough-password';

describe('timezone preference HTTP (S10-TZ-01)', () => {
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
    expect(login.body.user.timezone).toBeNull();
    expect(login.body.academyTimezone).toBe(DEFAULT_ACADEMY_TIMEZONE);
  });

  it('requires authentication', async () => {
    const response = await request(app)
      .patch('/auth/me/timezone')
      .send({ timezone: 'Europe/Madrid' });
    expect(response.status).toBe(401);
  });

  it('persists an IANA timezone and returns it on /auth/me', async () => {
    const patched = await request(app)
      .patch('/auth/me/timezone')
      .set('Cookie', cookie)
      .send({ timezone: 'Europe/Madrid' });
    expect(patched.status).toBe(200);
    expect(patched.body.user.timezone).toBe('Europe/Madrid');
    expect(patched.body.academyTimezone).toBe(DEFAULT_ACADEMY_TIMEZONE);

    const me = await request(app).get('/auth/me').set('Cookie', cookie);
    expect(me.status).toBe(200);
    expect(me.body.user.timezone).toBe('Europe/Madrid');
  });

  it('clears the preference with null', async () => {
    await request(app)
      .patch('/auth/me/timezone')
      .set('Cookie', cookie)
      .send({ timezone: 'America/Mexico_City' });

    const cleared = await request(app)
      .patch('/auth/me/timezone')
      .set('Cookie', cookie)
      .send({ timezone: null });
    expect(cleared.status).toBe(200);
    expect(cleared.body.user.timezone).toBeNull();
  });

  it('rejects invalid timezone ids', async () => {
    const response = await request(app)
      .patch('/auth/me/timezone')
      .set('Cookie', cookie)
      .send({ timezone: 'GMT-3' });
    expect(response.status).toBe(400);
  });
});
