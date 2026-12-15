import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { hashPassword } from '../../lib/password.js';
import {
  buildTestApp,
  cookieFrom,
  SESSION_COOKIE,
  type TestApp,
} from '../../test/build-test-app.js';

describe('POST /users/administratives', () => {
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

  it('rejects anonymous callers', async () => {
    const response = await request(fixture.app)
      .post('/users/administratives')
      .send({
        email: 'admin@academia.test',
        password: 'admin-password-12',
      });

    expect(response.status).toBe(401);
  });

  it('forbids TEACHER from provisioning ADMINISTRATIVE', async () => {
    fixture.users.seed({
      id: 't-1',
      email: 'docente@academia.test',
      name: 'Docente',
      role: 'TEACHER',
      isActive: true,
      passwordHash: await hashPassword('teacher-password-12'),
    });

    const cookie = await loginAs('docente@academia.test', 'teacher-password-12');

    const response = await request(fixture.app)
      .post('/users/administratives')
      .set('Cookie', cookie!)
      .send({
        email: 'admin@academia.test',
        password: 'admin-password-12',
      });

    expect(response.status).toBe(403);
  });

  it('returns 403 when ADMINISTRATIVE lacks users.create', async () => {
    fixture.users.seed({
      id: 'a-1',
      email: 'staff@academia.test',
      name: 'Staff',
      role: 'ADMINISTRATIVE',
      isActive: true,
      passwordHash: await hashPassword('admin-password-12'),
    });

    const cookie = await loginAs('staff@academia.test', 'admin-password-12');

    const response = await request(fixture.app)
      .post('/users/administratives')
      .set('Cookie', cookie!)
      .send({
        email: 'otro@academia.test',
        password: 'admin-password-12',
      });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('lets DIRECTOR create an ADMINISTRATIVE that can log in', async () => {
    fixture.users.seed({
      id: 'd-1',
      email: 'directora@academia.test',
      name: 'Directora',
      role: 'DIRECTOR',
      isActive: true,
      passwordHash: await hashPassword('director-password-12'),
    });

    const cookie = await loginAs('directora@academia.test', 'director-password-12');

    const created = await request(fixture.app)
      .post('/users/administratives')
      .set('Cookie', cookie!)
      .send({
        email: 'Admin@Academia.Test',
        password: 'admin-password-12',
        name: 'Operaciones',
      });

    expect(created.status).toBe(201);
    expect(created.body.administrative).toMatchObject({
      id: expect.any(String),
      userId: expect.any(String),
      email: 'admin@academia.test',
      firstName: 'Operaciones',
      lastName: '—',
      salaryAmountMinor: null,
      salaryCurrency: null,
      isActive: true,
    });

    const login = await request(fixture.app).post('/auth/login').send({
      email: 'admin@academia.test',
      password: 'admin-password-12',
    });

    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('ADMINISTRATIVE');
  });

  it('lets DIRECTOR set HR salary on create and list/patch', async () => {
    fixture.users.seed({
      id: 'd-1',
      email: 'directora@academia.test',
      name: 'Directora',
      role: 'DIRECTOR',
      isActive: true,
      passwordHash: await hashPassword('director-password-12'),
    });

    const cookie = await loginAs('directora@academia.test', 'director-password-12');

    const created = await request(fixture.app)
      .post('/users/administratives')
      .set('Cookie', cookie!)
      .send({
        email: 'hr@academia.test',
        password: 'admin-password-12',
        firstName: 'Ana',
        lastName: 'López',
        salaryAmountMinor: '15000000',
        salaryCurrency: 'ARS',
      });

    expect(created.status).toBe(201);
    expect(created.body.administrative.salaryAmountMinor).toBe('15000000');
    expect(created.body.administrative.salaryCurrency).toBe('ARS');

    const list = await request(fixture.app)
      .get('/administratives')
      .set('Cookie', cookie!);
    expect(list.status).toBe(200);
    expect(list.body.administratives).toHaveLength(1);

    const patched = await request(fixture.app)
      .patch(`/administratives/${created.body.administrative.id}`)
      .set('Cookie', cookie!)
      .send({ salaryAmountMinor: null, salaryCurrency: null });
    expect(patched.status).toBe(200);
    expect(patched.body.administrative.salaryAmountMinor).toBeNull();
  });

  it('lets SUPER_ADMIN create an ADMINISTRATIVE', async () => {
    fixture.users.seed({
      id: 'sa-1',
      email: 'omegon.info@gmail.com',
      name: 'Omegon',
      role: 'SUPER_ADMIN',
      isActive: true,
      passwordHash: await hashPassword('superadmin-password'),
    });

    const cookie = await loginAs('omegon.info@gmail.com', 'superadmin-password');

    const created = await request(fixture.app)
      .post('/users/administratives')
      .set('Cookie', cookie!)
      .send({
        email: 'staff@academia.test',
        password: 'admin-password-12',
      });

    expect(created.status).toBe(201);
    expect(created.body.administrative.email).toBe('staff@academia.test');
    expect(created.body.administrative.isActive).toBe(true);
  });

  it('conflicts when the email belongs to another role', async () => {
    fixture.users.seed({
      id: 'd-1',
      email: 'directora@academia.test',
      name: 'Directora',
      role: 'DIRECTOR',
      isActive: true,
      passwordHash: await hashPassword('director-password-12'),
    });
    fixture.administratives.seed({
      id: 'd-1',
      email: 'directora@academia.test',
      name: 'Directora',
      role: 'DIRECTOR',
      isActive: true,
      passwordHash: await hashPassword('director-password-12'),
    });

    const cookie = await loginAs('directora@academia.test', 'director-password-12');

    const response = await request(fixture.app)
      .post('/users/administratives')
      .set('Cookie', cookie!)
      .send({
        email: 'directora@academia.test',
        password: 'admin-password-12',
      });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CONFLICT');
  });
});

describe('DELETE /administratives/:id (AMP-04 soft-deactivate)', () => {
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

  it('rejects anonymous callers', async () => {
    const response = await request(fixture.app).delete(
      '/administratives/00000000-0000-4000-8000-000000000001',
    );
    expect(response.status).toBe(401);
  });

  it('forbids TEACHER from deactivating', async () => {
    fixture.users.seed({
      id: 't-1',
      email: 'docente@academia.test',
      name: 'Docente',
      role: 'TEACHER',
      isActive: true,
      passwordHash: await hashPassword('teacher-password-12'),
    });
    const cookie = await loginAs('docente@academia.test', 'teacher-password-12');

    const response = await request(fixture.app)
      .delete('/administratives/00000000-0000-4000-8000-000000000001')
      .set('Cookie', cookie!);

    expect(response.status).toBe(403);
  });

  it('lets DIRECTOR soft-deactivate; login blocked; re-DELETE stays inactive', async () => {
    fixture.users.seed({
      id: 'd-1',
      email: 'directora@academia.test',
      name: 'Directora',
      role: 'DIRECTOR',
      isActive: true,
      passwordHash: await hashPassword('director-password-12'),
    });
    const cookie = await loginAs(
      'directora@academia.test',
      'director-password-12',
    );

    const created = await request(fixture.app)
      .post('/users/administratives')
      .set('Cookie', cookie!)
      .send({
        email: 'staff@academia.test',
        password: 'admin-password-12',
        firstName: 'Ana',
        lastName: 'Staff',
      });
    expect(created.status).toBe(201);
    const id = created.body.administrative.id as string;

    const deactivated = await request(fixture.app)
      .delete(`/administratives/${id}`)
      .set('Cookie', cookie!);
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.administrative.isActive).toBe(false);

    const login = await request(fixture.app).post('/auth/login').send({
      email: 'staff@academia.test',
      password: 'admin-password-12',
    });
    expect(login.status).toBe(401);

    const again = await request(fixture.app)
      .delete(`/administratives/${id}`)
      .set('Cookie', cookie!);
    expect(again.status).toBe(200);
    expect(again.body.administrative.isActive).toBe(false);

    const reactivated = await request(fixture.app)
      .patch(`/administratives/${id}`)
      .set('Cookie', cookie!)
      .send({ isActive: true });
    expect(reactivated.status).toBe(200);
    expect(reactivated.body.administrative.isActive).toBe(true);

    const loginAgain = await request(fixture.app).post('/auth/login').send({
      email: 'staff@academia.test',
      password: 'admin-password-12',
    });
    expect(loginAgain.status).toBe(200);
  });

  it('returns 404 for unknown id', async () => {
    fixture.users.seed({
      id: 'd-1',
      email: 'directora@academia.test',
      name: 'Directora',
      role: 'DIRECTOR',
      isActive: true,
      passwordHash: await hashPassword('director-password-12'),
    });
    const cookie = await loginAs(
      'directora@academia.test',
      'director-password-12',
    );

    const response = await request(fixture.app)
      .delete('/administratives/00000000-0000-4000-8000-000000000099')
      .set('Cookie', cookie!);
    expect(response.status).toBe(404);
  });
});

describe('DELETE /administratives/:id/permanent', () => {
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

  it('conflicts while still active; purges after deactivate', async () => {
    fixture.users.seed({
      id: 'd-1',
      email: 'directora@academia.test',
      name: 'Directora',
      role: 'DIRECTOR',
      isActive: true,
      passwordHash: await hashPassword('director-password-12'),
    });
    const cookie = await loginAs(
      'directora@academia.test',
      'director-password-12',
    );

    const created = await request(fixture.app)
      .post('/users/administratives')
      .set('Cookie', cookie!)
      .send({
        email: 'purge-me@academia.test',
        password: 'admin-password-12',
        firstName: 'Borrar',
        lastName: 'Me',
      });
    expect(created.status).toBe(201);
    const id = created.body.administrative.id as string;

    const whileActive = await request(fixture.app)
      .delete(`/administratives/${id}/permanent`)
      .set('Cookie', cookie!);
    expect(whileActive.status).toBe(409);

    await request(fixture.app)
      .delete(`/administratives/${id}`)
      .set('Cookie', cookie!);

    const purged = await request(fixture.app)
      .delete(`/administratives/${id}/permanent`)
      .set('Cookie', cookie!);
    expect(purged.status).toBe(204);

    const gone = await request(fixture.app)
      .get(`/administratives/${id}`)
      .set('Cookie', cookie!);
    expect(gone.status).toBe(404);

    const login = await request(fixture.app).post('/auth/login').send({
      email: 'purge-me@academia.test',
      password: 'admin-password-12',
    });
    expect(login.status).toBe(401);
  });
});
