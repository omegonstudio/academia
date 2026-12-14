import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Role } from '@academia/shared';
import { hashPassword } from '../../lib/password.js';
import {
  buildTestApp,
  cookieFrom,
  SESSION_COOKIE,
  type TestApp,
} from '../../test/build-test-app.js';

const PASSWORD = 'membership-password-12';

describe('Membership catalog routes (S11-MEM-02)', () => {
  let fixture: TestApp;

  beforeEach(async () => {
    fixture = await buildTestApp();
  });

  async function cookieFor(role: Role): Promise<string> {
    const email = `${role.toLowerCase()}-mem@academia.test`;
    fixture.users.seed({
      id: `user-mem-${role.toLowerCase()}`,
      email,
      name: role,
      role,
      isActive: true,
      passwordHash: await hashPassword(PASSWORD),
    });
    const response = await request(fixture.app)
      .post('/auth/login')
      .send({ email, password: PASSWORD });
    return cookieFrom(response.headers['set-cookie'], SESSION_COOKIE)!;
  }

  it('requires authentication', async () => {
    expect((await request(fixture.app).get('/membership/catalog')).status).toBe(401);
    expect((await request(fixture.app).get('/membership/plans')).status).toBe(401);
  });

  it('seeds the default plans with the expected amounts (strings, minor units)', async () => {
    const cookie = await cookieFor('STUDENT');
    const res = await request(fixture.app)
      .get('/membership/catalog')
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.benefits.length).toBeGreaterThan(5);
    const byCode = Object.fromEntries(
      res.body.plans.map((p: { code: string }) => [p.code, p]),
    );
    expect(res.body.plans.map((p: { code: string }) => p.code)).toEqual([
      'monthly',
      'quarterly',
      'annual',
    ]);
    expect(byCode['monthly']).toMatchObject({
      amountMinor: '3100',
      currency: 'EUR',
      billingPeriod: 'MONTH',
      monthlyEquivalentMinor: null,
    });
    expect(byCode['quarterly']).toMatchObject({
      amountMinor: '5115',
      billingPeriod: 'QUARTER',
      monthlyEquivalentMinor: '1705',
      savingsPercent: 45,
    });
    expect(byCode['annual']).toMatchObject({
      amountMinor: '18600',
      billingPeriod: 'YEAR',
      monthlyEquivalentMinor: '1550',
      savingsPercent: 50,
      isRecommended: true,
    });
  });

  it('lets every authenticated role read the catalog', async () => {
    for (const role of [
      'STUDENT',
      'TEACHER',
      'ADMINISTRATIVE',
      'DIRECTOR',
      'SUPER_ADMIN',
    ] as const) {
      const cookie = await cookieFor(role);
      const res = await request(fixture.app)
        .get('/membership/catalog')
        .set('Cookie', cookie);
      expect(res.status, role).toBe(200);
    }
  });

  it('catalog returns active plans only', async () => {
    const director = await cookieFor('DIRECTOR');
    const student = await cookieFor('STUDENT');
    const list = await request(fixture.app)
      .get('/membership/plans')
      .set('Cookie', director);
    const monthly = list.body.plans.find(
      (p: { code: string }) => p.code === 'monthly',
    );

    const off = await request(fixture.app)
      .post(`/membership/plans/${monthly.id}/deactivate`)
      .set('Cookie', director);
    expect(off.status).toBe(200);
    expect(off.body.plan.isActive).toBe(false);

    const catalog = await request(fixture.app)
      .get('/membership/catalog')
      .set('Cookie', student);
    expect(catalog.body.plans.map((p: { code: string }) => p.code)).toEqual([
      'quarterly',
      'annual',
    ]);

    // Staff list still includes the inactive plan.
    const all = await request(fixture.app)
      .get('/membership/plans')
      .set('Cookie', director);
    expect(all.body.plans).toHaveLength(3);

    const on = await request(fixture.app)
      .post(`/membership/plans/${monthly.id}/activate`)
      .set('Cookie', director);
    expect(on.body.plan.isActive).toBe(true);
  });

  it('lets DIRECTOR and SUPER_ADMIN create, read, update and reorder', async () => {
    for (const role of ['DIRECTOR', 'SUPER_ADMIN'] as const) {
      const cookie = await cookieFor(role);
      const code = `plan-${role.toLowerCase().replace('_', '-')}`;

      const created = await request(fixture.app)
        .post('/membership/plans')
        .set('Cookie', cookie)
        .send({
          code,
          name: 'Semestral',
          billingPeriod: 'QUARTER',
          amountMinor: '9000',
          monthlyEquivalentMinor: '1500',
          savingsPercent: 50,
          highlights: ['Facturación semestral'],
        });
      expect(created.status, role).toBe(201);
      expect(created.body.plan).toMatchObject({
        code,
        amountMinor: '9000',
        currency: 'EUR',
        isActive: true,
      });
      const id = created.body.plan.id as string;

      const got = await request(fixture.app)
        .get(`/membership/plans/${id}`)
        .set('Cookie', cookie);
      expect(got.status).toBe(200);

      const patched = await request(fixture.app)
        .patch(`/membership/plans/${id}`)
        .set('Cookie', cookie)
        .send({ name: 'Semestral 2', amountMinor: '9500' });
      expect(patched.status).toBe(200);
      expect(patched.body.plan).toMatchObject({
        name: 'Semestral 2',
        amountMinor: '9500',
        code,
      });
    }

    const cookie = await cookieFor('DIRECTOR');
    const list = await request(fixture.app)
      .get('/membership/plans')
      .set('Cookie', cookie);
    const ids = (list.body.plans as Array<{ id: string }>)
      .map((p) => p.id)
      .reverse();
    const reordered = await request(fixture.app)
      .patch('/membership/plans/reorder')
      .set('Cookie', cookie)
      .send({ orderedIds: ids });
    expect(reordered.status).toBe(200);
    expect(reordered.body.plans.map((p: { id: string }) => p.id)).toEqual(ids);
  });

  it('returns 400/404/409 for invalid input', async () => {
    const cookie = await cookieFor('DIRECTOR');
    const list = await request(fixture.app)
      .get('/membership/plans')
      .set('Cookie', cookie);
    const monthly = list.body.plans[0];

    expect(
      (
        await request(fixture.app)
          .patch(`/membership/plans/${monthly.id}`)
          .set('Cookie', cookie)
          .send({ amountMinor: '0' })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(fixture.app)
          .patch(`/membership/plans/${monthly.id}`)
          .set('Cookie', cookie)
          .send({ code: 'hacked' })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(fixture.app)
          .patch(`/membership/plans/${monthly.id}`)
          .set('Cookie', cookie)
          .send({ savingsPercent: 20 })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(fixture.app)
          .patch('/membership/plans/00000000-0000-4000-8000-000000000000')
          .set('Cookie', cookie)
          .send({ name: 'x' })
      ).status,
    ).toBe(404);
    expect(
      (await request(fixture.app).get('/membership/plans/not-a-uuid').set('Cookie', cookie))
        .status,
    ).toBe(404);
    expect(
      (
        await request(fixture.app)
          .post('/membership/plans')
          .set('Cookie', cookie)
          .send({
            code: 'monthly',
            name: 'Dup',
            billingPeriod: 'MONTH',
            amountMinor: '1000',
          })
      ).status,
    ).toBe(409);
    expect(
      (
        await request(fixture.app)
          .patch('/membership/plans/reorder')
          .set('Cookie', cookie)
          .send({ orderedIds: [monthly.id] })
      ).status,
    ).toBe(400);
  });

  it('lets ADMINISTRATIVE read plans but not mutate', async () => {
    const cookie = await cookieFor('ADMINISTRATIVE');
    const list = await request(fixture.app)
      .get('/membership/plans')
      .set('Cookie', cookie);
    expect(list.status).toBe(200);
    const id = list.body.plans[0].id as string;

    expect(
      (await request(fixture.app).get(`/membership/plans/${id}`).set('Cookie', cookie))
        .status,
    ).toBe(200);
    expect(
      (
        await request(fixture.app)
          .patch(`/membership/plans/${id}`)
          .set('Cookie', cookie)
          .send({ name: 'Nope' })
      ).status,
    ).toBe(403);
    expect(
      (
        await request(fixture.app)
          .post('/membership/plans')
          .set('Cookie', cookie)
          .send({
            code: 'x1',
            name: 'X',
            billingPeriod: 'MONTH',
            amountMinor: '1000',
          })
      ).status,
    ).toBe(403);
    expect(
      (
        await request(fixture.app)
          .post(`/membership/plans/${id}/deactivate`)
          .set('Cookie', cookie)
      ).status,
    ).toBe(403);
    expect(
      (
        await request(fixture.app)
          .patch('/membership/plans/reorder')
          .set('Cookie', cookie)
          .send({ orderedIds: [id] })
      ).status,
    ).toBe(403);
  });

  it('forbids TEACHER and STUDENT on admin list and mutations', async () => {
    const director = await cookieFor('DIRECTOR');
    const list = await request(fixture.app)
      .get('/membership/plans')
      .set('Cookie', director);
    const id = list.body.plans[0].id as string;

    for (const role of ['TEACHER', 'STUDENT'] as const) {
      const cookie = await cookieFor(role);
      expect(
        (await request(fixture.app).get('/membership/plans').set('Cookie', cookie)).status,
        role,
      ).toBe(403);
      expect(
        (await request(fixture.app).get(`/membership/plans/${id}`).set('Cookie', cookie))
          .status,
        role,
      ).toBe(403);
      expect(
        (
          await request(fixture.app)
            .patch(`/membership/plans/${id}`)
            .set('Cookie', cookie)
            .send({ name: 'Nope' })
        ).status,
        role,
      ).toBe(403);
      expect(
        (
          await request(fixture.app)
            .post(`/membership/plans/${id}/activate`)
            .set('Cookie', cookie)
        ).status,
        role,
      ).toBe(403);
      expect(
        (
          await request(fixture.app)
            .post('/membership/plans')
            .set('Cookie', cookie)
            .send({
              code: 'x2',
              name: 'X',
              billingPeriod: 'MONTH',
              amountMinor: '1000',
            })
        ).status,
        role,
      ).toBe(403);
    }
  });

  describe('plan history (S11-MEM-06)', () => {
    it('lets DIRECTOR and SUPER_ADMIN read history newest first with the actor', async () => {
      const director = await cookieFor('DIRECTOR');
      const superAdmin = await cookieFor('SUPER_ADMIN');
      const list = await request(fixture.app)
        .get('/membership/plans')
        .set('Cookie', director);
      const monthly = list.body.plans[0];

      const patched = await request(fixture.app)
        .patch(`/membership/plans/${monthly.id}`)
        .set('Cookie', director)
        .send({ amountMinor: '3300' });
      expect(patched.status).toBe(200);
      await request(fixture.app)
        .patch(`/membership/plans/${monthly.id}`)
        .set('Cookie', superAdmin)
        .send({ name: 'Mensual 2' });

      for (const cookie of [director, superAdmin]) {
        const res = await request(fixture.app)
          .get(`/membership/plans/${monthly.id}/history`)
          .set('Cookie', cookie);
        expect(res.status).toBe(200);
        expect(
          res.body.revisions.map((r: { amountMinor: string }) => r.amountMinor),
        ).toEqual(['3300', '3300', '3100']);
        expect(res.body.revisions[0]).toMatchObject({
          planId: monthly.id,
          name: 'Mensual 2',
          currency: 'EUR',
          billingPeriod: 'MONTH',
          changedByUserId: 'user-mem-super_admin',
        });
        expect(res.body.revisions[1].changedByUserId).toBe('user-mem-director');
        expect(res.body.revisions[2].changedByUserId).toBeNull();
      }
    });

    it('records the actor of a created plan', async () => {
      const director = await cookieFor('DIRECTOR');
      const created = await request(fixture.app)
        .post('/membership/plans')
        .set('Cookie', director)
        .send({
          code: 'semestral',
          name: 'Semestral',
          billingPeriod: 'QUARTER',
          amountMinor: '9000',
        });
      expect(created.status).toBe(201);
      const res = await request(fixture.app)
        .get(`/membership/plans/${created.body.plan.id}/history`)
        .set('Cookie', director);
      expect(res.body.revisions).toHaveLength(1);
      expect(res.body.revisions[0]).toMatchObject({
        amountMinor: '9000',
        changedByUserId: 'user-mem-director',
      });
    });

    it('is read-only: history cannot be written', async () => {
      const director = await cookieFor('DIRECTOR');
      const list = await request(fixture.app)
        .get('/membership/plans')
        .set('Cookie', director);
      const id = list.body.plans[0].id as string;
      for (const method of ['patch', 'put', 'post', 'delete'] as const) {
        const agent = request(fixture.app);
        const res = await agent[method](`/membership/plans/${id}/history`)
          .set('Cookie', director)
          .send({ amountMinor: '1' });
        expect(res.status, method).toBe(404);
      }
      const after = await request(fixture.app)
        .get(`/membership/plans/${id}/history`)
        .set('Cookie', director);
      expect(after.body.revisions).toHaveLength(1);
    });

    it('requires authentication, SUPER_ADMIN/DIRECTOR and an existing plan', async () => {
      const director = await cookieFor('DIRECTOR');
      const list = await request(fixture.app)
        .get('/membership/plans')
        .set('Cookie', director);
      const id = list.body.plans[0].id as string;

      expect(
        (await request(fixture.app).get(`/membership/plans/${id}/history`)).status,
      ).toBe(401);
      for (const role of ['ADMINISTRATIVE', 'TEACHER', 'STUDENT'] as const) {
        const cookie = await cookieFor(role);
        expect(
          (
            await request(fixture.app)
              .get(`/membership/plans/${id}/history`)
              .set('Cookie', cookie)
          ).status,
          role,
        ).toBe(403);
      }
      expect(
        (
          await request(fixture.app)
            .get('/membership/plans/00000000-0000-4000-8000-000000000000/history')
            .set('Cookie', director)
        ).status,
      ).toBe(404);
      expect(
        (
          await request(fixture.app)
            .get('/membership/plans/not-a-uuid/history')
            .set('Cookie', director)
        ).status,
      ).toBe(404);
    });
  });
});
