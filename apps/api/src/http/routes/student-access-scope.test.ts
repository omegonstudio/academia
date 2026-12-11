import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { hashPassword } from '../../lib/password.js';
import {
  buildTestApp,
  cookieFrom,
  SESSION_COOKIE,
  type TestApp,
} from '../../test/build-test-app.js';

const PASSWORD = 'access-scope-pass-12';

describe('Student access scope (S11-MEM-04, #66)', () => {
  let fixture: TestApp;
  let director: string;

  async function login(email: string, password = PASSWORD) {
    const response = await request(fixture.app)
      .post('/auth/login')
      .send({ email, password });
    return {
      status: response.status,
      cookie: cookieFrom(response.headers['set-cookie'], SESSION_COOKIE),
      body: response.body as { user?: { accessScope?: string } },
    };
  }

  async function seedStaff(role: 'DIRECTOR' | 'ADMINISTRATIVE' | 'TEACHER') {
    const email = `${role.toLowerCase()}-scope@academia.test`;
    fixture.users.seed({
      id: `user-scope-${role.toLowerCase()}`,
      email,
      name: role,
      role,
      isActive: true,
      passwordHash: await hashPassword(PASSWORD),
    });
    return (await login(email)).cookie!;
  }

  async function createStudent(email: string) {
    const res = await request(fixture.app)
      .post('/students')
      .set('Cookie', director)
      .send({
        email,
        password: PASSWORD,
        firstName: 'Ana',
        lastName: 'Scope',
        level: 'A1',
      });
    expect(res.status).toBe(201);
    return res.body.student as { id: string; accessScope: string };
  }

  beforeEach(async () => {
    fixture = await buildTestApp();
    director = await seedStaff('DIRECTOR');
  });

  it('defaults existing/new students to FULL and exposes it on the session', async () => {
    const student = await createStudent('full@academia.test');
    expect(student.accessScope).toBe('FULL');

    const session = await login('full@academia.test');
    expect(session.status).toBe(200);
    expect(session.body.user?.accessScope).toBe('FULL');

    const me = await request(fixture.app)
      .get('/students/me')
      .set('Cookie', session.cookie!);
    expect(me.status).toBe(200);
    expect(me.body.student.accessScope).toBe('FULL');

    const materials = await request(fixture.app)
      .get('/students/me/materials')
      .set('Cookie', session.cookie!);
    expect(materials.status).toBe(200);
  });

  it('keeps staff FULL regardless of scope', async () => {
    const teacher = await seedStaff('TEACHER');
    const me = await request(fixture.app)
      .get('/auth/me')
      .set('Cookie', teacher);
    expect(me.status).toBe(200);
    expect(me.body.user.accessScope).toBe('FULL');
    expect(
      (await request(fixture.app).get('/classes').set('Cookie', director))
        .status,
    ).toBe(200);
  });

  describe('MEMBERSHIP_ONLY student', () => {
    let cookie: string;

    beforeEach(async () => {
      const student = await createStudent('lapsed@academia.test');
      const flip = await request(fixture.app)
        .patch(`/students/${student.id}/access-scope`)
        .set('Cookie', director)
        .send({ accessScope: 'MEMBERSHIP_ONLY' });
      expect(flip.status).toBe(200);
      expect(flip.body.student.accessScope).toBe('MEMBERSHIP_ONLY');
      // The profile itself stays active: lapse is not a ban (#66).
      expect(flip.body.student.isActive).toBe(true);

      const session = await login('lapsed@academia.test');
      expect(session.status).toBe(200);
      expect(session.body.user?.accessScope).toBe('MEMBERSHIP_ONLY');
      cookie = session.cookie!;
    });

    it('is blocked with ACADEMIC_ACCESS_PAUSED on hub/academic/finance routes', async () => {
      for (const path of [
        '/students/me',
        '/students/me/materials',
        '/students/me/attendance?from=2026-01-01&to=2026-01-31',
        '/students/me/finance',
        '/students/me/finance/submissions',
        '/classes',
      ]) {
        const res = await request(fixture.app).get(path).set('Cookie', cookie);
        expect(res.status, path).toBe(403);
        expect(res.body.error.code, path).toBe('ACADEMIC_ACCESS_PAUSED');
      }
      const pay = await request(fixture.app)
        .post(
          '/students/me/finance/charges/00000000-0000-4000-8000-000000000000/pay',
        )
        .set('Cookie', cookie);
      expect(pay.status).toBe(403);
      expect(pay.body.error.code).toBe('ACADEMIC_ACCESS_PAUSED');
    });

    it('can still use session, catalog and notifications routes', async () => {
      const catalog = await request(fixture.app)
        .get('/membership/catalog')
        .set('Cookie', cookie);
      expect(catalog.status).toBe(200);
      expect(catalog.body.plans.length).toBeGreaterThan(0);

      const me = await request(fixture.app).get('/auth/me').set('Cookie', cookie);
      expect(me.status).toBe(200);
      expect(me.body.user.accessScope).toBe('MEMBERSHIP_ONLY');

      const tz = await request(fixture.app)
        .patch('/auth/me/timezone')
        .set('Cookie', cookie)
        .send({ timezone: 'Europe/Madrid' });
      expect(tz.status).toBe(200);

      const bell = await request(fixture.app)
        .get('/notifications')
        .set('Cookie', cookie);
      expect(bell.status).toBe(200);

      const logout = await request(fixture.app).post('/auth/logout');
      expect(logout.status).toBeLessThan(300);
    });

    it('does not unlock when the student is flipped back to FULL', async () => {
      const list = await request(fixture.app)
        .get('/students')
        .set('Cookie', director);
      const id = list.body.students[0].id as string;
      const back = await request(fixture.app)
        .patch(`/students/${id}/access-scope`)
        .set('Cookie', director)
        .send({ accessScope: 'FULL' });
      expect(back.status).toBe(200);
      const res = await request(fixture.app)
        .get('/students/me/materials')
        .set('Cookie', cookie);
      expect(res.status).toBe(200);
    });

    it('still cannot log in when the User is inactive (unchanged auth)', async () => {
      fixture.users.patch(
        fixture.users.getByEmailSync('lapsed@academia.test')!.id,
        { isActive: false },
      );
      const res = await login('lapsed@academia.test');
      expect(res.status).toBe(401);
    });
  });

  describe('PATCH /students/:id/access-scope permissions', () => {
    it('is limited to DIRECTOR and SUPER_ADMIN', async () => {
      const student = await createStudent('perm@academia.test');
      const admin = await seedStaff('ADMINISTRATIVE');
      const teacher = await seedStaff('TEACHER');
      const studentSession = await login('perm@academia.test');

      for (const cookie of [admin, teacher, studentSession.cookie!]) {
        const res = await request(fixture.app)
          .patch(`/students/${student.id}/access-scope`)
          .set('Cookie', cookie)
          .send({ accessScope: 'MEMBERSHIP_ONLY' });
        expect(res.status).toBe(403);
      }
      expect(
        (
          await request(fixture.app)
            .patch(`/students/${student.id}/access-scope`)
            .send({ accessScope: 'MEMBERSHIP_ONLY' })
        ).status,
      ).toBe(401);
    });

    it('validates the payload and unknown ids', async () => {
      const student = await createStudent('valid@academia.test');
      const bad = await request(fixture.app)
        .patch(`/students/${student.id}/access-scope`)
        .set('Cookie', director)
        .send({ accessScope: 'NOPE' });
      expect(bad.status).toBe(400);

      const missing = await request(fixture.app)
        .patch('/students/00000000-0000-4000-8000-000000000000/access-scope')
        .set('Cookie', director)
        .send({ accessScope: 'FULL' });
      expect(missing.status).toBe(404);
    });
  });
});
