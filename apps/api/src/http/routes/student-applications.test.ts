import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { hashPassword } from '../../lib/password.js';
import {
  buildTestApp,
  cookieFrom,
  SESSION_COOKIE,
  type TestApp,
} from '../../test/build-test-app.js';

const PASSWORD = 'director-apps-12xx';

async function directorSession(fixture: TestApp): Promise<string> {
  fixture.users.seed({
    id: 'director-apps-1',
    email: 'director-apps@academia.test',
    name: 'Director',
    role: 'DIRECTOR',
    isActive: true,
    passwordHash: await hashPassword(PASSWORD),
  });
  const res = await request(fixture.app)
    .post('/auth/login')
    .send({ email: 'director-apps@academia.test', password: PASSWORD });
  expect(res.status).toBe(200);
  return cookieFrom(res.headers['set-cookie'], SESSION_COOKIE)!;
}

describe('student applications', () => {
  it('public submit → staff list → approve creates student + invite path', async () => {
    const fixture = await buildTestApp();
    const cookie = await directorSession(fixture);

    const submit = await request(fixture.app)
      .post('/public/student-applications')
      .send({
        email: 'nuevo@ejemplo.com',
        firstName: 'Ana',
        lastName: 'Pérez',
        selfReportedLevel: 'A2',
        goals: 'Quiero hablar con fluidez',
      });
    expect(submit.status).toBe(201);
    expect(submit.body).toEqual({ ok: true });

    const dup = await request(fixture.app)
      .post('/public/student-applications')
      .send({
        email: 'nuevo@ejemplo.com',
        firstName: 'Ana',
        lastName: 'Pérez',
      });
    expect(dup.status).toBe(409);

    const list = await request(fixture.app)
      .get('/student-applications?status=PENDING')
      .set('Cookie', cookie);
    expect(list.status).toBe(200);
    expect(list.body.applications).toHaveLength(1);
    const applicationId = list.body.applications[0].id as string;

    const approve = await request(fixture.app)
      .post(`/student-applications/${applicationId}/approve`)
      .set('Cookie', cookie)
      .send({ level: 'A2' });
    expect(approve.status).toBe(200);
    expect(approve.body.application.status).toBe('APPROVED');
    expect(approve.body.student.email).toBe('nuevo@ejemplo.com');
    expect(approve.body.student.level).toBe('A2');

    const students = await request(fixture.app)
      .get('/students')
      .set('Cookie', cookie);
    expect(students.status).toBe(200);
    expect(
      students.body.students.some(
        (row: { email: string }) => row.email === 'nuevo@ejemplo.com',
      ),
    ).toBe(true);
  });

  it('reject marks REJECTED', async () => {
    const fixture = await buildTestApp();
    const cookie = await directorSession(fixture);

    await request(fixture.app).post('/public/student-applications').send({
      email: 'rechazo@ejemplo.com',
      firstName: 'Luis',
      lastName: 'Gómez',
    });

    const list = await request(fixture.app)
      .get('/student-applications?status=PENDING')
      .set('Cookie', cookie);
    const id = list.body.applications[0].id as string;

    const reject = await request(fixture.app)
      .post(`/student-applications/${id}/reject`)
      .set('Cookie', cookie)
      .send({ reviewNotes: 'Nivel no alineado' });
    expect(reject.status).toBe(200);
    expect(reject.body.application.status).toBe('REJECTED');
  });

  it('GET /notifications/email-status returns flags without secrets', async () => {
    const fixture = await buildTestApp();
    const cookie = await directorSession(fixture);
    const res = await request(fixture.app)
      .get('/notifications/email-status')
      .set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ enabled: false, configured: false });
  });
});
