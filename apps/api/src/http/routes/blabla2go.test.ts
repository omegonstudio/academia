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

const PASSWORD = 'blabla2go-admin-12';

async function sessionFor(
  fixture: TestApp,
  role: Role,
): Promise<{ cookie: string; userId: string }> {
  const userId = `user-b2g-${role.toLowerCase()}`;
  const email = `${role.toLowerCase()}-b2g@academia.test`;
  fixture.users.seed({
    id: userId,
    email,
    name: role,
    role,
    isActive: true,
    passwordHash: await hashPassword(PASSWORD),
  });
  const res = await request(fixture.app)
    .post('/auth/login')
    .send({ email, password: PASSWORD });
  expect(res.status).toBe(200);
  return {
    cookie: cookieFrom(res.headers['set-cookie'], SESSION_COOKIE)!,
    userId,
  };
}

describe('Blabla2Go offer routes (DECISIONS #67)', () => {
  it('GET /public/blabla2go returns seeded 6ª edición without auth', async () => {
    const fixture = await buildTestApp();
    const res = await request(fixture.app).get('/public/blabla2go');
    expect(res.status).toBe(200);
    expect(res.body.offer.title).toBe('Blabla2Go');
    expect(res.body.offer.priceAmountMinor).toBe('6200');
    expect(res.body.offer.firstSessionDate).toBe('2026-03-25');
    expect(res.body.offer.firstSessionTime).toBe('20:30');
    expect(res.body.offer.enrollUrl).toMatch(/^https:\/\//);
    expect(res.body.offer).not.toHaveProperty('updatedByUserId');
  });

  it('lets DIRECTOR read and patch; ADMINISTRATIVE is read-only; TEACHER/STUDENT forbidden', async () => {
    const fixture = await buildTestApp();
    const director = await sessionFor(fixture, 'DIRECTOR');
    const admin = await sessionFor(fixture, 'ADMINISTRATIVE');
    const teacher = await sessionFor(fixture, 'TEACHER');
    const student = await sessionFor(fixture, 'STUDENT');

    const read = await request(fixture.app)
      .get('/blabla2go/offer')
      .set('Cookie', director.cookie);
    expect(read.status).toBe(200);
    expect(read.body.offer.updatedByUserId).toBeNull();

    const patched = await request(fixture.app)
      .patch('/blabla2go/offer')
      .set('Cookie', director.cookie)
      .send({
        editionLabel: '7ª edición · Junio 2026',
        priceAmountMinor: '6900',
        firstSessionDate: '2026-06-24',
        firstSessionTime: '19:00',
        audienceQuestions: ['¿Nueva pregunta de copy?'],
      });
    expect(patched.status).toBe(200);
    expect(patched.body.offer.editionLabel).toBe('7ª edición · Junio 2026');
    expect(patched.body.offer.priceAmountMinor).toBe('6900');
    expect(patched.body.offer.firstSessionDate).toBe('2026-06-24');
    expect(patched.body.offer.audienceQuestions).toEqual([
      '¿Nueva pregunta de copy?',
    ]);
    expect(patched.body.offer.updatedByUserId).toBe(director.userId);

    const publicAfter = await request(fixture.app).get('/public/blabla2go');
    expect(publicAfter.body.offer.editionLabel).toBe('7ª edición · Junio 2026');
    expect(publicAfter.body.offer.priceAmountMinor).toBe('6900');

    expect(
      (
        await request(fixture.app)
          .get('/blabla2go/offer')
          .set('Cookie', admin.cookie)
      ).status,
    ).toBe(200);

    expect(
      (
        await request(fixture.app)
          .patch('/blabla2go/offer')
          .set('Cookie', admin.cookie)
          .send({ title: 'No' })
      ).status,
    ).toBe(403);

    for (const cookie of [teacher.cookie, student.cookie]) {
      expect(
        (
          await request(fixture.app)
            .get('/blabla2go/offer')
            .set('Cookie', cookie)
        ).status,
      ).toBe(403);
      expect(
        (
          await request(fixture.app)
            .patch('/blabla2go/offer')
            .set('Cookie', cookie)
            .send({ title: 'No' })
        ).status,
      ).toBe(403);
    }
  });

  it('rejects empty PATCH and non-https enrollUrl', async () => {
    const fixture = await buildTestApp();
    const director = await sessionFor(fixture, 'DIRECTOR');

    expect(
      (
        await request(fixture.app)
          .patch('/blabla2go/offer')
          .set('Cookie', director.cookie)
          .send({})
      ).status,
    ).toBe(400);

    expect(
      (
        await request(fixture.app)
          .patch('/blabla2go/offer')
          .set('Cookie', director.cookie)
          .send({ enrollUrl: 'http://insecure.example/pay' })
      ).status,
    ).toBe(400);
  });
});
