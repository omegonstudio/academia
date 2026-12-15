import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { Role } from '@academia/shared';
import { hashPassword } from '../../lib/password.js';
import {
  buildTestApp,
  cookieFrom,
  SESSION_COOKIE,
  type TestApp,
} from '../../test/build-test-app.js';
import { cronSecretMatches } from '../middleware/cron-secret.js';

const PASSWORD = 'membership-cron-12';
const PATH = '/membership/subscriptions/lapse-expired';
const SECRET = 'cron-secret-for-tests-0123456789abcdef';

async function sessionFor(fixture: TestApp, role: Role): Promise<string> {
  const email = `${role.toLowerCase()}-cron@academia.test`;
  fixture.users.seed({
    id: `user-cron-${role.toLowerCase()}`,
    email,
    name: role,
    role,
    isActive: true,
    passwordHash: await hashPassword(PASSWORD),
  });
  const res = await request(fixture.app)
    .post('/auth/login')
    .send({ email, password: PASSWORD });
  return cookieFrom(res.headers['set-cookie'], SESSION_COOKIE)!;
}

describe('cronSecretMatches', () => {
  it('matches only identical values, regardless of length', () => {
    expect(cronSecretMatches(SECRET, SECRET)).toBe(true);
    expect(cronSecretMatches(`${SECRET}x`, SECRET)).toBe(false);
    expect(cronSecretMatches('', SECRET)).toBe(false);
    expect(cronSecretMatches('short', SECRET)).toBe(false);
  });
});

describe('POST /membership/subscriptions/lapse-expired — scheduler auth (MEM-05b)', () => {
  describe('with MEMBERSHIP_LAPSE_CRON_SECRET configured', () => {
    it('accepts the cron header without a session', async () => {
      const fixture = await buildTestApp({ membershipLapseCronSecret: SECRET });
      const res = await request(fixture.app)
        .post(PATH)
        .set('x-cron-secret', SECRET);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ lapsed: 0, subscriptionIds: [] });
      // The secret is never echoed back.
      expect(JSON.stringify(res.body)).not.toContain(SECRET);
    });

    it('rejects a wrong or empty secret with 401', async () => {
      const fixture = await buildTestApp({ membershipLapseCronSecret: SECRET });
      for (const value of ['wrong', `${SECRET}x`, '']) {
        const res = await request(fixture.app)
          .post(PATH)
          .set('x-cron-secret', value);
        expect(res.status, JSON.stringify(value)).toBe(401);
        expect(JSON.stringify(res.body)).not.toContain(SECRET);
      }
    });

    it('a wrong header does not fall back to a valid director session', async () => {
      const fixture = await buildTestApp({ membershipLapseCronSecret: SECRET });
      const cookie = await sessionFor(fixture, 'DIRECTOR');
      const res = await request(fixture.app)
        .post(PATH)
        .set('Cookie', cookie)
        .set('x-cron-secret', 'wrong');
      expect(res.status).toBe(401);
    });

    it('still requires auth without header, and keeps the role gate for sessions', async () => {
      const fixture = await buildTestApp({ membershipLapseCronSecret: SECRET });
      expect((await request(fixture.app).post(PATH)).status).toBe(401);
      for (const role of ['TEACHER', 'ADMINISTRATIVE', 'STUDENT'] as const) {
        const cookie = await sessionFor(fixture, role);
        expect(
          (await request(fixture.app).post(PATH).set('Cookie', cookie)).status,
          role,
        ).toBe(403);
      }
    });

    it('director and super admin sessions still work', async () => {
      const fixture = await buildTestApp({ membershipLapseCronSecret: SECRET });
      for (const role of ['DIRECTOR', 'SUPER_ADMIN'] as const) {
        const cookie = await sessionFor(fixture, role);
        const res = await request(fixture.app).post(PATH).set('Cookie', cookie);
        expect(res.status, role).toBe(200);
        expect(res.body).toEqual({ lapsed: 0, subscriptionIds: [] });
      }
    });

    it('the cron header does not open other membership routes', async () => {
      const fixture = await buildTestApp({ membershipLapseCronSecret: SECRET });
      const create = await request(fixture.app)
        .post('/membership/plans')
        .set('x-cron-secret', SECRET)
        .send({});
      expect(create.status).toBe(401);
      const list = await request(fixture.app)
        .get('/membership/plans')
        .set('x-cron-secret', SECRET);
      expect(list.status).toBe(401);
    });
  });

  describe('without a configured secret', () => {
    it('rejects any cron header (even empty) with 403', async () => {
      const fixture = await buildTestApp();
      for (const value of [SECRET, '']) {
        const res = await request(fixture.app)
          .post(PATH)
          .set('x-cron-secret', value);
        expect(res.status, JSON.stringify(value)).toBe(403);
      }
    });

    it('rejects the cron header when the configured secret is empty', async () => {
      const fixture = await buildTestApp({ membershipLapseCronSecret: '' });
      const res = await request(fixture.app).post(PATH).set('x-cron-secret', '');
      expect(res.status).toBe(403);
    });

    it('director session still works', async () => {
      const fixture = await buildTestApp();
      const cookie = await sessionFor(fixture, 'DIRECTOR');
      const res = await request(fixture.app).post(PATH).set('Cookie', cookie);
      expect(res.status).toBe(200);
    });
  });
});
