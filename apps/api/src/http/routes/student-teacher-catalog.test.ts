import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { hashPassword } from '../../lib/password.js';
import {
  buildTestApp,
  cookieFrom,
  SESSION_COOKIE,
  type TestApp,
} from '../../test/build-test-app.js';

describe('Student teacher catalog (AMP-05)', () => {
  let fixture: TestApp;

  beforeEach(async () => {
    fixture = await buildTestApp();
  });

  async function loginAs(
    email: string,
    password: string,
  ): Promise<string | undefined> {
    const response = await request(fixture.app)
      .post('/auth/login')
      .send({ email, password });
    return cookieFrom(response.headers['set-cookie'], SESSION_COOKIE);
  }

  async function seedDirector(): Promise<string> {
    fixture.users.seed({
      id: 'director-stc-1',
      email: 'directora@academia.test',
      name: 'DIRECTOR',
      role: 'DIRECTOR',
      isActive: true,
      passwordHash: await hashPassword('director-password-12'),
    });
    return (await loginAs(
      'directora@academia.test',
      'director-password-12',
    ))!;
  }

  async function createStudent(
    cookie: string,
    email: string,
    level = 'A1',
  ): Promise<{ id: string; cookie: string }> {
    const created = await request(fixture.app)
      .post('/students')
      .set('Cookie', cookie)
      .send({
        email,
        password: 'student-password-12',
        firstName: 'Ana',
        lastName: 'Pérez',
        level,
      });
    expect(created.status).toBe(201);
    const studentCookie = await loginAs(email, 'student-password-12');
    return { id: created.body.student.id as string, cookie: studentCookie! };
  }

  async function createTeacher(
    cookie: string,
    email: string,
    levels: string[],
    availability = 'AVAILABLE',
  ): Promise<string> {
    const response = await request(fixture.app)
      .post('/teachers')
      .set('Cookie', cookie)
      .send({
        email,
        password: 'teacher-password-12',
        firstName: 'Eva',
        lastName: email.split('@')[0],
        levels,
        availability,
      });
    expect(response.status).toBe(201);
    return response.body.teacher.id as string;
  }

  it('rejects non-students and anonymous callers', async () => {
    expect((await request(fixture.app).get('/students/me/teachers')).status).toBe(
      401,
    );
    const director = await seedDirector();
    expect(
      (
        await request(fixture.app)
          .get('/students/me/teachers')
          .set('Cookie', director)
      ).status,
    ).toBe(403);
  });

  it('lists compatible teachers and allows self-assign', async () => {
    const director = await seedDirector();
    const match = await createTeacher(director, 'a1@academia.test', ['A1', 'B1']);
    await createTeacher(director, 'c2@academia.test', ['C2']);
    await createTeacher(director, 'busy@academia.test', ['A1'], 'UNAVAILABLE');
    const student = await createStudent(director, 'alumno@academia.test', 'A1');

    const catalog = await request(fixture.app)
      .get('/students/me/teachers')
      .set('Cookie', student.cookie);
    expect(catalog.status).toBe(200);
    expect(catalog.body.teachers.map((row: { id: string }) => row.id)).toEqual([
      match,
    ]);
    expect(catalog.body.selectedTeacherId).toBeNull();
    expect(catalog.body.teachers[0]).not.toHaveProperty('email');
    expect(catalog.body.teachers[0]).not.toHaveProperty(
      'effectiveAcademyPercentage',
    );

    const assigned = await request(fixture.app)
      .post('/students/me/teacher')
      .set('Cookie', student.cookie)
      .send({ teacherId: match });
    expect(assigned.status).toBe(200);
    expect(assigned.body.assignment.teacherId).toBe(match);

    const own = await request(fixture.app)
      .get('/students/me/teacher')
      .set('Cookie', student.cookie);
    expect(own.status).toBe(200);
    expect(own.body.assignment.teacherId).toBe(match);
    expect(own.body.teacher.id).toBe(match);

    const after = await request(fixture.app)
      .get('/students/me/teachers')
      .set('Cookie', student.cookie);
    expect(after.body.selectedTeacherId).toBe(match);
  });

  it('rejects incompatible teacher on self-assign', async () => {
    const director = await seedDirector();
    const high = await createTeacher(director, 'c1@academia.test', ['C1']);
    const student = await createStudent(director, 'alumno@academia.test', 'A1');

    const response = await request(fixture.app)
      .post('/students/me/teacher')
      .set('Cookie', student.cookie)
      .send({ teacherId: high });
    expect(response.status).toBe(400);
  });
});
