import { beforeEach, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  applyClassCancellationBilling,
  studentCanAcceptNewClassDebt,
  studentMaySeeMeetingUrl,
} from './student-class-debt.js';
import { createInMemoryFinanceStore } from './in-memory-finance-store.js';
import { createChargeForClassSession } from './charge-service.js';
import { createPayment, succeedPayment } from './payment-service.js';
import { getOrCreateFinanceSettings } from './finance-settings-service.js';

const actorUserId = randomUUID();
const teacherId = randomUUID();
const studentId = randomUUID();
const courseId = randomUUID();
const groupId = randomUUID();

describe('student-class-debt (#75)', () => {
  const store = createInMemoryFinanceStore();

  beforeEach(() => {
    store.clear();
  });

  async function seedOneToOneCharge(classSessionId: string) {
    store.seedClassSession({
      classSessionId,
      studentId,
      groupId,
      courseId,
      serviceType: 'ONE_TO_ONE_60',
      teacherId,
      courseAmountMinor: 10000n,
      courseCurrency: 'ARS',
      studentEnrolled: true,
    });
    return createChargeForClassSession(store, {
      classSessionId,
      studentId,
      createdByUserId: actorUserId,
    });
  }

  it('allows meetingUrl with 0 or 1 OPEN class debt; blocks at 2', async () => {
    expect(await studentMaySeeMeetingUrl(store, studentId)).toBe(true);
    expect(await studentCanAcceptNewClassDebt(store, studentId)).toBe(true);

    await seedOneToOneCharge(randomUUID());
    expect(await studentMaySeeMeetingUrl(store, studentId)).toBe(true);
    expect(await studentCanAcceptNewClassDebt(store, studentId)).toBe(false);

    // Force a second OPEN class debt via store seed path used by tests.
    const secondSession = randomUUID();
    store.seedClassSession({
      classSessionId: secondSession,
      studentId,
      groupId: randomUUID(),
      courseId,
      serviceType: 'ONE_TO_ONE_60',
      teacherId,
      courseAmountMinor: 10000n,
      courseCurrency: 'ARS',
      studentEnrolled: true,
    });
    // Bypass debt cap by writing charge directly for gate assertion.
    await store.createCharge({
      studentId,
      amountMinor: 10000n,
      currency: 'ARS',
      courseId,
      groupId,
      enrollmentId: null,
      classSessionId: secondSession,
      subscriptionId: null,
      description: 'second',
      createdByUserId: actorUserId,
      periodStart: null,
      periodEnd: null,
    });

    expect(await studentMaySeeMeetingUrl(store, studentId)).toBe(false);
  });

  it('hides meetingUrl when an OPEN package/membership charge exists', async () => {
    const subscriptionId = randomUUID();
    await store.createCharge({
      studentId,
      amountMinor: 50000n,
      currency: 'ARS',
      courseId: null,
      groupId: null,
      enrollmentId: null,
      classSessionId: null,
      subscriptionId,
      description: 'membership',
      createdByUserId: actorUserId,
      periodStart: null,
      periodEnd: null,
    });
    expect(await studentMaySeeMeetingUrl(store, studentId)).toBe(false);
  });

  it('cancels OPEN charge when notice window is met; keeps when too late', async () => {
    await getOrCreateFinanceSettings(store);
    const farSession = randomUUID();
    const nearSession = randomUUID();
    const farCharge = await seedOneToOneCharge(farSession);
    const nearCharge = await seedOneToOneCharge(nearSession);

    const now = new Date('2026-12-18T12:00:00.000Z');
    const farStart = new Date('2026-12-20T12:00:00.000Z'); // 48h
    const nearStart = new Date('2026-12-18T20:00:00.000Z'); // 8h

    expect(
      await applyClassCancellationBilling(store, {
        classSessionId: farSession,
        startAt: farStart,
        noticeHours: 48,
        now,
      }),
    ).toBe('charge_cancelled');
    expect((await store.findChargeById(farCharge.id))!.status).toBe(
      'CANCELLED',
    );

    expect(
      await applyClassCancellationBilling(store, {
        classSessionId: nearSession,
        startAt: nearStart,
        noticeHours: 48,
        now,
      }),
    ).toBe('charge_kept');
    expect((await store.findChargeById(nearCharge.id))!.status).toBe('OPEN');
  });

  it('keeps charge when payment already SUCCEEDED (cancelCharge blocked)', async () => {
    const sessionId = randomUUID();
    const charge = await seedOneToOneCharge(sessionId);
    const payment = await createPayment(store, {
      chargeId: charge.id,
      provider: 'MANUAL',
      idempotencyKey: `debt-test-${sessionId}`,
      createdByUserId: actorUserId,
    });
    await succeedPayment(store, payment.id);

    const outcome = await applyClassCancellationBilling(store, {
      classSessionId: sessionId,
      startAt: new Date('2026-12-25T12:00:00.000Z'),
      noticeHours: 48,
      now: new Date('2026-12-18T12:00:00.000Z'),
    });
    expect(outcome).toBe('skipped');
  });
});
