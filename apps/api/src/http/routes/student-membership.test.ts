import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Role } from '@academia/shared';
import { succeedPayment } from '../../domain/finance/payment-service.js';
import { createPaymentSubmission } from '../../domain/finance/payment-submission-service.js';
import { hashPassword } from '../../lib/password.js';
import {
  buildTestApp,
  cookieFrom,
  SESSION_COOKIE,
  type TestApp,
} from '../../test/build-test-app.js';

const PASSWORD = 'student-membership-12';

describe('Student membership checkout (S11-MEM-05, #65/#66)', () => {
  let fixture: TestApp;

  async function loginAs(email: string): Promise<string> {
    const res = await request(fixture.app)
      .post('/auth/login')
      .send({ email, password: PASSWORD });
    expect(res.status).toBe(200);
    return cookieFrom(res.headers['set-cookie'], SESSION_COOKIE)!;
  }

  async function seedStudent(
    email: string,
    accessScope: 'FULL' | 'MEMBERSHIP_ONLY' = 'MEMBERSHIP_ONLY',
  ) {
    const student = await fixture.studentRegistry.createWithNewUser({
      email,
      passwordHash: await hashPassword(PASSWORD),
      firstName: 'Mem',
      lastName: email.split('@')[0]!,
      level: 'A1',
      isActive: true,
    });
    await fixture.studentRegistry.updateAccessScope(student.id, accessScope);
    return { student, cookie: await loginAs(email) };
  }

  async function seedStaff(role: Exclude<Role, 'STUDENT'>) {
    const email = `${role.toLowerCase()}-memstu@academia.test`;
    fixture.users.seed({
      id: `user-memstu-${role.toLowerCase()}`,
      email,
      name: role,
      role,
      isActive: true,
      passwordHash: await hashPassword(PASSWORD),
    });
    return loginAs(email);
  }

  async function planId(code: string): Promise<string> {
    const plans = await fixture.membershipPlans.list();
    const found = plans.find((plan) => plan.code === code);
    if (found) return found.id;
    // Plans are seeded lazily on the first catalog read.
    const cookie = await seedStaff('DIRECTOR');
    await request(fixture.app).get('/membership/plans').set('Cookie', cookie);
    return (await planId(code));
  }

  beforeEach(async () => {
    fixture = await buildTestApp();
  });

  it('requires authentication and a STUDENT role', async () => {
    expect((await request(fixture.app).get('/students/me/membership')).status).toBe(
      401,
    );
    expect(
      (await request(fixture.app).post('/students/me/membership/checkout')).status,
    ).toBe(401);

    const monthly = await planId('monthly');
    for (const role of ['TEACHER', 'DIRECTOR', 'ADMINISTRATIVE'] as const) {
      const cookie = await seedStaff(role);
      const get = await request(fixture.app)
        .get('/students/me/membership')
        .set('Cookie', cookie);
      expect(get.status, role).toBe(403);
      const post = await request(fixture.app)
        .post('/students/me/membership/checkout')
        .set('Cookie', cookie)
        .send({ planId: monthly });
      expect(post.status, role).toBe(403);
    }
  });

  it('validates the checkout body', async () => {
    const { cookie } = await seedStudent('badbody@academia.test');
    for (const body of [{}, { planId: 'nope' }, { planId: 1 }]) {
      const res = await request(fixture.app)
        .post('/students/me/membership/checkout')
        .set('Cookie', cookie)
        .send(body);
      expect(res.status).toBe(400);
    }
    const unknown = await request(fixture.app)
      .post('/students/me/membership/checkout')
      .set('Cookie', cookie)
      .send({ planId: '00000000-0000-4000-8000-000000000000' });
    expect(unknown.status).toBe(404);
  });

  it('MEMBERSHIP_ONLY: checkout → pay → SUCCEEDED unlocks FULL, never before', async () => {
    const { student, cookie } = await seedStudent('lapsed@academia.test');
    const annual = await planId('annual');

    const empty = await request(fixture.app)
      .get('/students/me/membership')
      .set('Cookie', cookie);
    expect(empty.status).toBe(200);
    expect(empty.body).toEqual({
      accessScope: 'MEMBERSHIP_ONLY',
      subscription: null,
      openCharge: null,
    });

    const catalog = await request(fixture.app)
      .get('/membership/catalog')
      .set('Cookie', cookie);
    expect(catalog.status).toBe(200);

    const checkout = await request(fixture.app)
      .post('/students/me/membership/checkout')
      .set('Cookie', cookie)
      .send({ planId: annual });
    expect(checkout.status).toBe(201);
    expect(checkout.body.subscription).toMatchObject({
      status: 'PENDING_PAYMENT',
      planCode: 'annual',
      amountMinor: '18600',
      currency: 'EUR',
      billingPeriod: 'YEAR',
      activatedAt: null,
    });
    expect(checkout.body.charge).toMatchObject({
      status: 'OPEN',
      amountMinor: '18600',
      currency: 'EUR',
    });
    const chargeId = checkout.body.charge.id as string;

    // Idempotent: same plan returns the same contract + charge (200).
    const again = await request(fixture.app)
      .post('/students/me/membership/checkout')
      .set('Cookie', cookie)
      .send({ planId: annual });
    expect(again.status).toBe(200);
    expect(again.body.subscription.id).toBe(checkout.body.subscription.id);
    expect(again.body.charge.id).toBe(chargeId);

    // Selecting a plan alone grants nothing.
    const stillPaused = await request(fixture.app)
      .get('/classes')
      .set('Cookie', cookie);
    expect(stillPaused.status).toBe(403);
    expect(stillPaused.body.error.code).toBe('ACADEMIC_ACCESS_PAUSED');
    const state = await request(fixture.app)
      .get('/students/me/membership')
      .set('Cookie', cookie);
    expect(state.body.accessScope).toBe('MEMBERSHIP_ONLY');
    expect(state.body.subscription.status).toBe('PENDING_PAYMENT');
    expect(state.body.openCharge.id).toBe(chargeId);

    // The membership-scoped pay path is reachable while MEMBERSHIP_ONLY.
    const pay = await request(fixture.app)
      .post(`/students/me/membership/charges/${chargeId}/pay`)
      .set('Cookie', cookie);
    expect(pay.status).toBe(201);
    expect(pay.body.payment).toMatchObject({
      status: 'PENDING',
      chargeId,
      provider: 'STRIPE',
    });
    expect(pay.body.payment).not.toHaveProperty('idempotencyKey');

    // Payment pending ≠ paid: still paused.
    expect(
      (await request(fixture.app).get('/classes').set('Cookie', cookie)).status,
    ).toBe(403);

    // Provider confirms (webhook/manual approval → succeedPayment).
    const result = await succeedPayment(fixture.finance, pay.body.payment.id);
    expect(result.allocation).toBeNull();
    expect(await fixture.finance.listAllocations({})).toHaveLength(0);

    const after = await request(fixture.app)
      .get('/students/me/membership')
      .set('Cookie', cookie);
    expect(after.status).toBe(200);
    expect(after.body.accessScope).toBe('FULL');
    expect(after.body.subscription.status).toBe('ACTIVE');
    expect(after.body.subscription.currentPeriodEnd).toEqual(
      expect.any(String),
    );
    expect(after.body.openCharge).toBeNull();

    const me = await request(fixture.app).get('/auth/me').set('Cookie', cookie);
    expect(me.body.user.accessScope).toBe('FULL');
    expect(
      (await request(fixture.app).get('/students/me/materials').set('Cookie', cookie))
        .status,
    ).toBe(200);
    expect(
      (await fixture.studentRegistry.findById(student.id))?.accessScope,
    ).toBe('FULL');

    // Already ACTIVE: a new checkout is a conflict, not a second charge.
    const dup = await request(fixture.app)
      .post('/students/me/membership/checkout')
      .set('Cookie', cookie)
      .send({ planId: annual });
    expect(dup.status).toBe(409);
  });

  it('switching plans while pending replaces the previous attempt', async () => {
    const { cookie } = await seedStudent('switch@academia.test');
    const first = await request(fixture.app)
      .post('/students/me/membership/checkout')
      .set('Cookie', cookie)
      .send({ planId: await planId('monthly') });
    const second = await request(fixture.app)
      .post('/students/me/membership/checkout')
      .set('Cookie', cookie)
      .send({ planId: await planId('quarterly') });
    expect(second.status).toBe(201);
    expect(second.body.subscription.id).not.toBe(first.body.subscription.id);
    expect(second.body.charge.amountMinor).toBe('5115');

    const state = await request(fixture.app)
      .get('/students/me/membership')
      .set('Cookie', cookie);
    expect(state.body.subscription.planCode).toBe('quarterly');
    expect(state.body.openCharge.id).toBe(second.body.charge.id);

    // The superseded charge is no longer payable.
    const stale = await request(fixture.app)
      .post(`/students/me/membership/charges/${first.body.charge.id}/pay`)
      .set('Cookie', cookie);
    expect(stale.status).toBe(400);
  });

  it('IDOR: a student cannot pay or see another student membership charge', async () => {
    const a = await seedStudent('idor-a@academia.test');
    const b = await seedStudent('idor-b@academia.test');
    const monthly = await planId('monthly');

    const checkoutA = await request(fixture.app)
      .post('/students/me/membership/checkout')
      .set('Cookie', a.cookie)
      .send({ planId: monthly });
    expect(checkoutA.status).toBe(201);
    const chargeA = checkoutA.body.charge.id as string;

    // Body-supplied identity is ignored / rejected: only planId is accepted.
    const spoof = await request(fixture.app)
      .post('/students/me/membership/checkout')
      .set('Cookie', b.cookie)
      .send({ planId: monthly, studentId: a.student.id });
    expect(spoof.status).toBe(400);

    const payAsB = await request(fixture.app)
      .post(`/students/me/membership/charges/${chargeA}/pay`)
      .set('Cookie', b.cookie);
    expect(payAsB.status).toBe(404);

    const stateB = await request(fixture.app)
      .get('/students/me/membership')
      .set('Cookie', b.cookie);
    expect(stateB.body.subscription).toBeNull();
    expect(stateB.body.openCharge).toBeNull();

    // B has its own, independent contract.
    const checkoutB = await request(fixture.app)
      .post('/students/me/membership/checkout')
      .set('Cookie', b.cookie)
      .send({ planId: monthly });
    expect(checkoutB.status).toBe(201);
    expect(checkoutB.body.subscription.id).not.toBe(
      checkoutA.body.subscription.id,
    );
    expect(checkoutB.body.charge.id).not.toBe(chargeA);
  });

  it('the membership pay path rejects non-membership charges', async () => {
    const { student, cookie } = await seedStudent('classcharge@academia.test');
    const charge = await fixture.finance.createCharge({
      studentId: student.id,
      amountMinor: 1000n,
      currency: 'ARS',
      courseId: null,
      groupId: null,
      enrollmentId: null,
      classSessionId: null,
      description: 'Clase',
      createdByUserId: student.userId,
      periodStart: null,
      periodEnd: null,
    });
    const res = await request(fixture.app)
      .post(`/students/me/membership/charges/${charge.id}/pay`)
      .set('Cookie', cookie);
    expect(res.status).toBe(404);
    // And the generic finance hub stays blocked while MEMBERSHIP_ONLY.
    const hub = await request(fixture.app)
      .post(`/students/me/finance/charges/${charge.id}/pay`)
      .set('Cookie', cookie);
    expect(hub.status).toBe(403);
    expect(hub.body.error.code).toBe('ACADEMIC_ACCESS_PAUSED');
  });

  it('a FULL student can also subscribe, and scope stays FULL', async () => {
    const { cookie } = await seedStudent('full@academia.test', 'FULL');
    const checkout = await request(fixture.app)
      .post('/students/me/membership/checkout')
      .set('Cookie', cookie)
      .send({ planId: await planId('monthly') });
    expect(checkout.status).toBe(201);
    const state = await request(fixture.app)
      .get('/students/me/membership')
      .set('Cookie', cookie);
    expect(state.body.accessScope).toBe('FULL');
    expect(state.body.subscription.status).toBe('PENDING_PAYMENT');
  });

  describe('POST /membership/subscriptions/lapse-expired (MEM-05b)', () => {
    const PATH = '/membership/subscriptions/lapse-expired';

    async function activate(email: string, periodEnd: Date, plan = 'monthly') {
      const { student, cookie } = await seedStudent(email);
      const checkout = await request(fixture.app)
        .post('/students/me/membership/checkout')
        .set('Cookie', cookie)
        .send({ planId: await planId(plan) });
      const pay = await request(fixture.app)
        .post(
          `/students/me/membership/charges/${checkout.body.charge.id}/pay`,
        )
        .set('Cookie', cookie);
      await succeedPayment(fixture.finance, pay.body.payment.id);
      const subscriptionId = checkout.body.subscription.id as string;
      await fixture.membershipPlans.updateSubscription(subscriptionId, {
        currentPeriodEnd: periodEnd,
      });
      return { student, cookie, subscriptionId };
    }

    it('requires authentication and SUPER_ADMIN/DIRECTOR', async () => {
      expect((await request(fixture.app).post(PATH)).status).toBe(401);
      for (const role of ['TEACHER', 'ADMINISTRATIVE'] as const) {
        const cookie = await seedStaff(role);
        expect(
          (await request(fixture.app).post(PATH).set('Cookie', cookie)).status,
          role,
        ).toBe(403);
      }
      const { cookie } = await seedStudent('lapse-student@academia.test');
      expect(
        (await request(fixture.app).post(PATH).set('Cookie', cookie)).status,
      ).toBe(403);
    });

    it('DIRECTOR lapses only expired subscriptions; idempotent; student can reactivate', async () => {
      const expired = await activate(
        'lapse-expired@academia.test',
        new Date(Date.now() - 60_000),
      );
      const live = await activate(
        'lapse-live@academia.test',
        new Date(Date.now() + 86_400_000),
      );
      expect(
        (await fixture.studentRegistry.findById(expired.student.id))
          ?.accessScope,
      ).toBe('FULL');

      const director = await seedStaff('DIRECTOR');
      const res = await request(fixture.app).post(PATH).set('Cookie', director);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        lapsed: 1,
        subscriptionIds: [expired.subscriptionId],
      });

      expect(
        (await fixture.membershipPlans.findSubscriptionById(
          expired.subscriptionId,
        ))?.status,
      ).toBe('EXPIRED');
      expect(
        (await fixture.studentRegistry.findById(expired.student.id))
          ?.accessScope,
      ).toBe('MEMBERSHIP_ONLY');
      expect(
        (await fixture.membershipPlans.findSubscriptionById(
          live.subscriptionId,
        ))?.status,
      ).toBe('ACTIVE');
      expect(
        (await fixture.studentRegistry.findById(live.student.id))?.accessScope,
      ).toBe('FULL');

      // The lapsed student is limited again but keeps the membership shell.
      const blocked = await request(fixture.app)
        .get('/classes')
        .set('Cookie', expired.cookie);
      expect(blocked.status).toBe(403);
      expect(blocked.body.error.code).toBe('ACADEMIC_ACCESS_PAUSED');
      const state = await request(fixture.app)
        .get('/students/me/membership')
        .set('Cookie', expired.cookie);
      expect(state.status).toBe(200);
      expect(state.body.subscription.status).toBe('EXPIRED');
      const reactivate = await request(fixture.app)
        .post('/students/me/membership/checkout')
        .set('Cookie', expired.cookie)
        .send({ planId: await planId('monthly') });
      expect(reactivate.status).toBe(201);

      const again = await request(fixture.app).post(PATH).set('Cookie', director);
      expect(again.status).toBe(200);
      expect(again.body).toEqual({ lapsed: 0, subscriptionIds: [] });
    });

    it('SUPER_ADMIN can trigger it too', async () => {
      const cookie = await seedStaff('SUPER_ADMIN');
      const res = await request(fixture.app).post(PATH).set('Cookie', cookie);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ lapsed: 0, subscriptionIds: [] });
    });
  });

  describe('Membership transfer receipts (MEM-05d)', () => {
    const PDF = Buffer.from('%PDF-1.7\n% receipt\n');

    async function openMembership(email: string, plan = 'monthly') {
      const seeded = await seedStudent(email);
      const checkout = await request(fixture.app)
        .post('/students/me/membership/checkout')
        .set('Cookie', seeded.cookie)
        .send({ planId: await planId(plan) });
      expect(checkout.status).toBe(201);
      const charge = checkout.body.charge as {
        id: string;
        amountMinor: string;
        currency: string;
      };
      const body = {
        chargeId: charge.id,
        reportedAmountMinor: charge.amountMinor,
        reportedCurrency: charge.currency,
        paidAt: new Date().toISOString(),
        studentNote: 'Transferencia bancaria',
      };
      return { ...seeded, charge, subscriptionId: checkout.body.subscription.id as string, body };
    }

    async function attachReceipt(cookie: string, submissionId: string) {
      const upload = await request(fixture.app)
        .post(`/students/me/membership/submissions/${submissionId}/receipt/upload`)
        .set('Cookie', cookie)
        .send({
          mimeType: 'application/pdf',
          sizeBytes: PDF.length,
          originalFilename: 'comprobante.pdf',
        });
      expect(upload.status).toBe(201);
      const row = await fixture.paymentSubmissions.findById(submissionId);
      fixture.storage.put(row!.receiptStorageKey!, PDF, 'application/pdf');
      return request(fixture.app)
        .post(`/students/me/membership/submissions/${submissionId}/receipt/complete`)
        .set('Cookie', cookie);
    }

    async function classCharge(studentId: string, userId: string) {
      return fixture.finance.createCharge({
        studentId,
        amountMinor: 1000n,
        currency: 'EUR',
        courseId: null,
        groupId: null,
        enrollmentId: null,
        classSessionId: null,
        description: 'Clase',
        createdByUserId: userId,
        periodStart: null,
        periodEnd: null,
      });
    }

    it('requires auth and a STUDENT role', async () => {
      const paths = [
        ['get', '/students/me/membership/submissions'],
        ['post', '/students/me/membership/submissions'],
      ] as const;
      for (const [method, path] of paths) {
        expect((await request(fixture.app)[method](path)).status).toBe(401);
        const teacher = await seedStaff('TEACHER');
        const agent = request(fixture.app);
        const res = await agent[method](path).set('Cookie', teacher).send({});
        expect(res.status).toBe(403);
      }
      const teacher = await seedStaff('TEACHER');
      const id = '00000000-0000-4000-8000-000000000000';
      for (const path of [
        `/students/me/membership/submissions/${id}/receipt/upload`,
        `/students/me/membership/submissions/${id}/receipt/complete`,
      ]) {
        expect(
          (await request(fixture.app).post(path).set('Cookie', teacher).send({}))
            .status,
        ).toBe(403);
      }
      expect(
        (
          await request(fixture.app)
            .get(`/students/me/membership/submissions/${id}/receipt`)
            .set('Cookie', teacher)
        ).status,
      ).toBe(403);
    });

    it('MEMBERSHIP_ONLY: submit + receipt never grants access; staff approval activates', async () => {
      const { student, cookie, charge, body, subscriptionId } =
        await openMembership('receipt-flow@academia.test');

      // The generic finance hub stays blocked while MEMBERSHIP_ONLY.
      const hub = await request(fixture.app)
        .get('/students/me/finance/submissions')
        .set('Cookie', cookie);
      expect(hub.status).toBe(403);
      expect(hub.body.error.code).toBe('ACADEMIC_ACCESS_PAUSED');

      const created = await request(fixture.app)
        .post('/students/me/membership/submissions')
        .set('Cookie', cookie)
        .send(body);
      expect(created.status).toBe(201);
      expect(created.body.submission).toMatchObject({
        chargeId: charge.id,
        studentId: student.id,
        status: 'SUBMITTED',
        hasReceipt: false,
      });
      const submissionId = created.body.submission.id as string;

      const complete = await attachReceipt(cookie, submissionId);
      expect(complete.status).toBe(200);
      expect(complete.body.submission.hasReceipt).toBe(true);

      const listed = await request(fixture.app)
        .get(`/students/me/membership/submissions?chargeId=${charge.id}`)
        .set('Cookie', cookie);
      expect(listed.status).toBe(200);
      expect(listed.body.submissions.map((row: { id: string }) => row.id)).toEqual([
        submissionId,
      ]);
      const download = await request(fixture.app)
        .get(`/students/me/membership/submissions/${submissionId}/receipt`)
        .set('Cookie', cookie);
      expect(download.status).toBe(200);
      expect(download.body.downloadUrl).toContain('storage.test/download');

      // Sending the receipt is not a payment: still limited, still pending.
      expect(
        (await request(fixture.app).get('/classes').set('Cookie', cookie)).status,
      ).toBe(403);
      const pending = await request(fixture.app)
        .get('/students/me/membership')
        .set('Cookie', cookie);
      expect(pending.body.accessScope).toBe('MEMBERSHIP_ONLY');
      expect(pending.body.subscription.status).toBe('PENDING_PAYMENT');
      expect(pending.body.openCharge.id).toBe(charge.id);

      // Staff approval → MANUAL Payment → same activation path as PSP pay.
      const director = await seedStaff('DIRECTOR');
      const approve = await request(fixture.app)
        .post(`/finance/submissions/${submissionId}/approve`)
        .set('Cookie', director)
        .send({ moneyReceivedConfirmed: true });
      expect(approve.status).toBe(200);

      const active = await request(fixture.app)
        .get('/students/me/membership')
        .set('Cookie', cookie);
      expect(active.body.accessScope).toBe('FULL');
      expect(active.body.subscription.status).toBe('ACTIVE');
      expect(active.body.openCharge).toBeNull();
      expect(
        (await fixture.membershipPlans.findSubscriptionById(subscriptionId))
          ?.status,
      ).toBe('ACTIVE');
      expect(
        (await fixture.studentRegistry.findById(student.id))?.accessScope,
      ).toBe('FULL');
    });

    it('rejects non-membership and foreign charges (404) and validates the body', async () => {
      const a = await openMembership('receipt-a@academia.test');
      const b = await openMembership('receipt-b@academia.test');

      const nonMembership = await classCharge(a.student.id, a.student.userId);
      const res = await request(fixture.app)
        .post('/students/me/membership/submissions')
        .set('Cookie', a.cookie)
        .send({ ...a.body, chargeId: nonMembership.id, reportedAmountMinor: '1000' });
      expect(res.status).toBe(404);
      expect(await fixture.paymentSubmissions.list({ studentId: a.student.id })).toHaveLength(0);

      // Someone else's membership charge.
      const foreign = await request(fixture.app)
        .post('/students/me/membership/submissions')
        .set('Cookie', b.cookie)
        .send(a.body);
      expect(foreign.status).toBe(404);

      expect(
        (
          await request(fixture.app)
            .post('/students/me/membership/submissions')
            .set('Cookie', a.cookie)
            .send({ chargeId: 'nope' })
        ).status,
      ).toBe(400);

      // Amount must still match the charge (domain rule shared with the hub).
      const wrongAmount = await request(fixture.app)
        .post('/students/me/membership/submissions')
        .set('Cookie', a.cookie)
        .send({ ...a.body, reportedCurrency: 'ARS' });
      expect(wrongAmount.status).toBe(400);
    });

    it('hides non-membership submissions and other students submissions', async () => {
      const a = await openMembership('receipt-hide-a@academia.test');
      const b = await openMembership('receipt-hide-b@academia.test');

      const nonMembership = await classCharge(a.student.id, a.student.userId);
      const hubSubmission = await createPaymentSubmission(
        fixture.finance,
        fixture.paymentSubmissions,
        {
          studentId: a.student.id,
          actorUserId: a.student.userId,
          body: {
            chargeId: nonMembership.id,
            reportedAmountMinor: '1000',
            reportedCurrency: 'EUR',
            paidAt: new Date().toISOString(),
          },
        },
      );
      const membershipSubmission = await request(fixture.app)
        .post('/students/me/membership/submissions')
        .set('Cookie', a.cookie)
        .send(a.body);
      expect(membershipSubmission.status).toBe(201);

      const list = await request(fixture.app)
        .get('/students/me/membership/submissions')
        .set('Cookie', a.cookie);
      expect(list.body.submissions.map((row: { id: string }) => row.id)).toEqual([
        membershipSubmission.body.submission.id,
      ]);
      const byCharge = await request(fixture.app)
        .get(`/students/me/membership/submissions?chargeId=${nonMembership.id}`)
        .set('Cookie', a.cookie);
      expect(byCharge.body.submissions).toEqual([]);

      const upload = {
        mimeType: 'application/pdf',
        sizeBytes: PDF.length,
        originalFilename: 'x.pdf',
      };
      expect(
        (
          await request(fixture.app)
            .post(`/students/me/membership/submissions/${hubSubmission.id}/receipt/upload`)
            .set('Cookie', a.cookie)
            .send(upload)
        ).status,
      ).toBe(404);
      expect(
        (
          await request(fixture.app)
            .get(`/students/me/membership/submissions/${hubSubmission.id}/receipt`)
            .set('Cookie', a.cookie)
        ).status,
      ).toBe(404);

      // IDOR: B cannot touch A's membership submission.
      const foreignId = membershipSubmission.body.submission.id as string;
      expect(
        (
          await request(fixture.app)
            .post(`/students/me/membership/submissions/${foreignId}/receipt/upload`)
            .set('Cookie', b.cookie)
            .send(upload)
        ).status,
      ).toBe(404);
      expect(
        (
          await request(fixture.app)
            .get('/students/me/membership/submissions')
            .set('Cookie', b.cookie)
        ).body.submissions,
      ).toEqual([]);
    });
  });
});
