import { randomUUID } from 'node:crypto';
import type { AccessScope } from '@academia/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { createInMemoryFinanceStore } from '../finance/in-memory-finance-store.js';
import { createChargeForClassSession } from '../finance/charge-service.js';
import { createPayment, succeedPayment } from '../finance/payment-service.js';
import { confirmTotalRefund } from '../finance/refund-service.js';
import { FinanceValidationError } from '../finance/finance-errors.js';
import { createInMemoryMembershipStore } from './in-memory-membership-store.js';
import {
  activateSubscriptionOnPaymentSucceeded,
  addBillingPeriod,
  checkoutMembership,
  getStudentMembershipState,
  lapseExpiredMemberships,
  lapseSubscriptionToMembershipOnly,
  revokeSubscriptionOnPaymentRefunded,
  type MembershipActivationPorts,
} from './membership-checkout.js';
import { MembershipConflictError } from './membership-errors.js';
import { createMembershipService } from './membership-service.js';

const STUDENT_ID = randomUUID();
const OTHER_STUDENT_ID = randomUUID();
const ACTOR = randomUUID();

function setup() {
  const store = createInMemoryMembershipStore();
  const plans = createMembershipService(store);
  const finance = createInMemoryFinanceStore();
  const scopes = new Map<string, AccessScope>([
    [STUDENT_ID, 'MEMBERSHIP_ONLY'],
    [OTHER_STUDENT_ID, 'MEMBERSHIP_ONLY'],
  ]);
  const ports: MembershipActivationPorts = {
    subscriptions: store,
    setStudentAccessScope: async (id, scope) => {
      scopes.set(id, scope);
    },
  };
  finance.setMembershipActivator(async (charge) => {
    await activateSubscriptionOnPaymentSucceeded(ports, charge);
  });
  finance.setMembershipRevoker(async (charge) => {
    await revokeSubscriptionOnPaymentRefunded(ports, charge);
  });
  const deps = { plans, subscriptions: store, finance };
  return { store, plans, finance, scopes, ports, deps };
}

async function planByCode(
  plans: ReturnType<typeof setup>['plans'],
  code: string,
) {
  const all = await plans.listAll();
  return all.find((plan) => plan.code === code)!;
}

describe('addBillingPeriod', () => {
  it('adds calendar months in UTC and clamps the day', () => {
    expect(
      addBillingPeriod(new Date('2026-01-31T10:00:00Z'), 'MONTH').toISOString(),
    ).toBe('2026-02-28T10:00:00.000Z');
    expect(
      addBillingPeriod(new Date('2026-11-15T00:00:00Z'), 'QUARTER').toISOString(),
    ).toBe('2027-02-15T00:00:00.000Z');
    expect(
      addBillingPeriod(new Date('2028-02-29T00:00:00Z'), 'YEAR').toISOString(),
    ).toBe('2029-02-28T00:00:00.000Z');
  });
});

describe('checkoutMembership (S11-MEM-05)', () => {
  let ctx: ReturnType<typeof setup>;

  beforeEach(() => {
    ctx = setup();
  });

  it('creates a PENDING_PAYMENT subscription + OPEN charge with the frozen price', async () => {
    const annual = await planByCode(ctx.plans, 'annual');
    const result = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: annual.id,
      actorUserId: ACTOR,
    });

    expect(result.created).toBe(true);
    expect(result.subscription).toMatchObject({
      status: 'PENDING_PAYMENT',
      studentId: STUDENT_ID,
      planId: annual.id,
      frozenPlanCode: 'annual',
      frozenBillingPeriod: 'YEAR',
      frozenAmountMinor: 18600n,
      frozenCurrency: 'EUR',
      activatedAt: null,
    });
    expect(result.subscription.frozenBenefits.length).toBeGreaterThan(5);
    expect(result.charge).toMatchObject({
      status: 'OPEN',
      studentId: STUDENT_ID,
      subscriptionId: result.subscription.id,
      amountMinor: 18600n,
      currency: 'EUR',
      createdByUserId: ACTOR,
      courseId: null,
      groupId: null,
      enrollmentId: null,
      classSessionId: null,
    });
    expect(result.charge.periodStart).not.toBeNull();
    expect(result.charge.periodEnd!.getTime()).toBeGreaterThan(
      result.charge.periodStart!.getTime(),
    );

    // Plan selection alone never grants academic access.
    expect(ctx.scopes.get(STUDENT_ID)).toBe('MEMBERSHIP_ONLY');

    // Later catalog edits never mutate the contract or its charge.
    await ctx.plans.update(annual.id, { amountMinor: 99900n });
    const sub = await ctx.store.findSubscriptionById(result.subscription.id);
    expect(sub?.frozenAmountMinor).toBe(18600n);
    const charge = await ctx.finance.findChargeById(result.charge.id);
    expect(charge?.amountMinor).toBe(18600n);
  });

  it('logs catalog edits in history without rewriting frozen subscriptions (MEM-06)', async () => {
    const annual = await planByCode(ctx.plans, 'annual');
    const result = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: annual.id,
      actorUserId: ACTOR,
    });

    await ctx.plans.update(annual.id, { amountMinor: 99900n }, ACTOR);

    const history = await ctx.plans.listHistory(annual.id);
    expect(history.map((r) => r.amountMinor)).toEqual([99900n, 18600n]);
    expect(history[0]!.changedByUserId).toBe(ACTOR);

    const sub = await ctx.store.findSubscriptionById(result.subscription.id);
    expect(sub?.frozenAmountMinor).toBe(18600n);
    expect(sub?.frozenPlanName).toBe(result.subscription.frozenPlanName);
    expect(sub?.frozenHighlights).toEqual(result.subscription.frozenHighlights);
    expect((await ctx.plans.getById(annual.id)).amountMinor).toBe(99900n);
  });

  it('is idempotent for the same plan while PENDING_PAYMENT', async () => {
    const monthly = await planByCode(ctx.plans, 'monthly');
    const first = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: monthly.id,
      actorUserId: ACTOR,
    });
    const second = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: monthly.id,
      actorUserId: ACTOR,
    });
    expect(second.created).toBe(false);
    expect(second.subscription.id).toBe(first.subscription.id);
    expect(second.charge.id).toBe(first.charge.id);
    expect(await ctx.finance.listCharges({ studentId: STUDENT_ID })).toHaveLength(1);
  });

  it('re-creates a missing OPEN charge for the pending subscription', async () => {
    const monthly = await planByCode(ctx.plans, 'monthly');
    const first = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: monthly.id,
      actorUserId: ACTOR,
    });
    await ctx.finance.updateChargeStatus(first.charge.id, 'CANCELLED');
    const again = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: monthly.id,
      actorUserId: ACTOR,
    });
    expect(again.subscription.id).toBe(first.subscription.id);
    expect(again.charge.id).not.toBe(first.charge.id);
    expect(again.charge.status).toBe('OPEN');
  });

  it('replaces a pending checkout when another plan is chosen', async () => {
    const monthly = await planByCode(ctx.plans, 'monthly');
    const quarterly = await planByCode(ctx.plans, 'quarterly');
    const first = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: monthly.id,
      actorUserId: ACTOR,
    });
    const second = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: quarterly.id,
      actorUserId: ACTOR,
    });
    expect(second.subscription.id).not.toBe(first.subscription.id);
    expect(second.subscription.frozenPlanCode).toBe('quarterly');
    expect(
      (await ctx.store.findSubscriptionById(first.subscription.id))?.status,
    ).toBe('CANCELLED');
    expect((await ctx.finance.findChargeById(first.charge.id))?.status).toBe(
      'CANCELLED',
    );
    const open = await ctx.store.findOpenSubscriptionByStudent(STUDENT_ID);
    expect(open?.id).toBe(second.subscription.id);
  });

  it('refuses to replace a pending checkout while a payment is in flight', async () => {
    const monthly = await planByCode(ctx.plans, 'monthly');
    const quarterly = await planByCode(ctx.plans, 'quarterly');
    const first = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: monthly.id,
      actorUserId: ACTOR,
    });
    await createPayment(ctx.finance, {
      chargeId: first.charge.id,
      provider: 'STRIPE',
      idempotencyKey: 'mem-inflight',
    });
    await expect(
      checkoutMembership(ctx.deps, {
        studentId: STUDENT_ID,
        planId: quarterly.id,
        actorUserId: ACTOR,
      }),
    ).rejects.toBeInstanceOf(MembershipConflictError);
  });

  it('rejects inactive plans and an ACTIVE subscription', async () => {
    const monthly = await planByCode(ctx.plans, 'monthly');
    const annual = await planByCode(ctx.plans, 'annual');
    await ctx.plans.deactivate(monthly.id);
    await expect(
      checkoutMembership(ctx.deps, {
        studentId: STUDENT_ID,
        planId: monthly.id,
        actorUserId: ACTOR,
      }),
    ).rejects.toThrow(/not available/);

    const result = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: annual.id,
      actorUserId: ACTOR,
    });
    const payment = await createPayment(ctx.finance, {
      chargeId: result.charge.id,
      provider: 'STRIPE',
      idempotencyKey: 'mem-active',
    });
    await succeedPayment(ctx.finance, payment.id);

    await expect(
      checkoutMembership(ctx.deps, {
        studentId: STUDENT_ID,
        planId: annual.id,
        actorUserId: ACTOR,
      }),
    ).rejects.toBeInstanceOf(MembershipConflictError);
  });
});

describe('succeedPayment on membership charges (S11-MEM-05)', () => {
  it('activates the subscription and sets FULL without any teacher allocation', async () => {
    const ctx = setup();
    const quarterly = await planByCode(ctx.plans, 'quarterly');
    const { subscription, charge } = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: quarterly.id,
      actorUserId: ACTOR,
    });
    const payment = await createPayment(ctx.finance, {
      chargeId: charge.id,
      provider: 'STRIPE',
      idempotencyKey: 'mem-succeed',
    });
    expect(ctx.scopes.get(STUDENT_ID)).toBe('MEMBERSHIP_ONLY');

    const result = await succeedPayment(ctx.finance, payment.id);

    // No teacher exists anywhere in this fixture: no allocation, no error.
    expect(result.allocation).toBeNull();
    expect(result.payment.status).toBe('SUCCEEDED');
    expect(result.charge.status).toBe('PAID');
    expect(await ctx.finance.listAllocations({})).toHaveLength(0);

    const active = await ctx.store.findSubscriptionById(subscription.id);
    expect(active?.status).toBe('ACTIVE');
    expect(active?.activatedAt).toBeInstanceOf(Date);
    expect(active?.currentPeriodStart).toBeInstanceOf(Date);
    expect(active?.currentPeriodEnd!.getTime()).toBe(
      addBillingPeriod(active!.currentPeriodStart!, 'QUARTER').getTime(),
    );
    expect(ctx.scopes.get(STUDENT_ID)).toBe('FULL');
    // Another student is untouched.
    expect(ctx.scopes.get(OTHER_STUDENT_ID)).toBe('MEMBERSHIP_ONLY');

    const state = await getStudentMembershipState(ctx.deps, STUDENT_ID);
    expect(state.subscription?.status).toBe('ACTIVE');
    expect(state.openCharge).toBeNull();
  });

  it('keeps creating the teacher allocation for class charges (regression)', async () => {
    const ctx = setup();
    const teacherId = randomUUID();
    const classSessionId = randomUUID();
    ctx.finance.seedClassSession({
      classSessionId,
      groupId: randomUUID(),
      courseId: randomUUID(),
      serviceType: 'ONE_TO_ONE_60',
      teacherId,
      courseAmountMinor: 10000n,
      courseCurrency: 'ARS',
      studentEnrolled: true,
      studentId: STUDENT_ID,
    });
    const charge = await createChargeForClassSession(ctx.finance, {
      classSessionId,
      studentId: STUDENT_ID,
      createdByUserId: ACTOR,
    });
    expect(charge.subscriptionId).toBeNull();
    const payment = await createPayment(ctx.finance, {
      chargeId: charge.id,
      provider: 'MERCADOPAGO',
      idempotencyKey: 'class-regression',
    });
    const result = await succeedPayment(ctx.finance, payment.id);
    expect(result.allocation).not.toBeNull();
    expect(result.allocation!.teacherId).toBe(teacherId);
    // Class payments never touch the access scope.
    expect(ctx.scopes.get(STUDENT_ID)).toBe('MEMBERSHIP_ONLY');
  });

  it('rolls the payment back when activation fails', async () => {
    const ctx = setup();
    const monthly = await planByCode(ctx.plans, 'monthly');
    const { subscription, charge } = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: monthly.id,
      actorUserId: ACTOR,
    });
    await ctx.store.updateSubscription(subscription.id, {
      status: 'CANCELLED',
    });
    const payment = await createPayment(ctx.finance, {
      chargeId: charge.id,
      provider: 'STRIPE',
      idempotencyKey: 'mem-rollback',
    });
    await expect(succeedPayment(ctx.finance, payment.id)).rejects.toBeTruthy();
    expect((await ctx.finance.findPaymentById(payment.id))?.status).toBe(
      'PENDING',
    );
    expect((await ctx.finance.findChargeById(charge.id))?.status).toBe('OPEN');
    expect(ctx.scopes.get(STUDENT_ID)).toBe('MEMBERSHIP_ONLY');
  });
});

async function paidMembership(
  ctx: ReturnType<typeof setup>,
  code: string,
  key: string,
) {
  const plan = await planByCode(ctx.plans, code);
  const { subscription, charge } = await checkoutMembership(ctx.deps, {
    studentId: STUDENT_ID,
    planId: plan.id,
    actorUserId: ACTOR,
  });
  const payment = await createPayment(ctx.finance, {
    chargeId: charge.id,
    provider: 'STRIPE',
    idempotencyKey: key,
  });
  await succeedPayment(ctx.finance, payment.id);
  return { subscription, charge, payment };
}

describe('confirmTotalRefund on membership payments (S11-MEM-05c)', () => {
  it('refunds without allocations, cancels the subscription and limits the student', async () => {
    const ctx = setup();
    const { subscription, charge, payment } = await paidMembership(
      ctx,
      'quarterly',
      'mem-refund-1',
    );
    expect(ctx.scopes.get(STUDENT_ID)).toBe('FULL');

    const result = await confirmTotalRefund(ctx.finance, {
      paymentId: payment.id,
      reason: 'arrepentimiento',
      createdByUserId: ACTOR,
    });

    expect(result.payment.status).toBe('REFUNDED');
    expect(result.refund).toMatchObject({
      paymentId: payment.id,
      amountMinor: charge.amountMinor,
      currency: charge.currency,
    });
    expect(result.originalAllocation).toBeNull();
    expect(result.reversalAllocation).toBeNull();
    expect(await ctx.finance.listAllocations({})).toHaveLength(0);

    const cancelled = await ctx.store.findSubscriptionById(subscription.id);
    expect(cancelled?.status).toBe('CANCELLED');
    expect(cancelled?.cancelledAt).toBeInstanceOf(Date);
    expect(ctx.scopes.get(STUDENT_ID)).toBe('MEMBERSHIP_ONLY');
    expect(ctx.scopes.get(OTHER_STUDENT_ID)).toBe('MEMBERSHIP_ONLY');

    // Second refund is rejected and the student can check out again.
    await expect(
      confirmTotalRefund(ctx.finance, { paymentId: payment.id }),
    ).rejects.toBeTruthy();
    const monthly = await planByCode(ctx.plans, 'monthly');
    const again = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: monthly.id,
      actorUserId: ACTOR,
    });
    expect(again.created).toBe(true);
  });

  it('does not downgrade a student who already re-subscribed (terminal old subscription)', async () => {
    const ctx = setup();
    const first = await paidMembership(ctx, 'monthly', 'mem-refund-old');
    await lapseSubscriptionToMembershipOnly(ctx.ports, first.subscription.id);
    await paidMembership(ctx, 'annual', 'mem-refund-new');
    expect(ctx.scopes.get(STUDENT_ID)).toBe('FULL');

    const result = await confirmTotalRefund(ctx.finance, {
      paymentId: first.payment.id,
    });
    expect(result.payment.status).toBe('REFUNDED');
    expect(
      (await ctx.store.findSubscriptionById(first.subscription.id))?.status,
    ).toBe('EXPIRED');
    expect(ctx.scopes.get(STUDENT_ID)).toBe('FULL');
  });

  it('rolls the refund back when the access reversal fails', async () => {
    const ctx = setup();
    const { subscription, payment } = await paidMembership(
      ctx,
      'monthly',
      'mem-refund-rollback',
    );
    ctx.finance.setMembershipRevoker(async () => {
      throw new FinanceValidationError('boom');
    });
    await expect(
      confirmTotalRefund(ctx.finance, { paymentId: payment.id }),
    ).rejects.toBeInstanceOf(FinanceValidationError);
    expect((await ctx.finance.findPaymentById(payment.id))?.status).toBe(
      'SUCCEEDED',
    );
    expect(await ctx.finance.findRefundByPaymentId(payment.id)).toBeNull();
    expect(
      (await ctx.store.findSubscriptionById(subscription.id))?.status,
    ).toBe('ACTIVE');
    expect(ctx.scopes.get(STUDENT_ID)).toBe('FULL');
  });

  it('keeps class refunds unchanged: REVERSAL allocation, access scope untouched', async () => {
    const ctx = setup();
    const classSessionId = randomUUID();
    ctx.finance.seedClassSession({
      classSessionId,
      groupId: randomUUID(),
      courseId: randomUUID(),
      serviceType: 'ONE_TO_ONE_60',
      teacherId: randomUUID(),
      courseAmountMinor: 10000n,
      courseCurrency: 'ARS',
      studentEnrolled: true,
      studentId: STUDENT_ID,
    });
    const charge = await createChargeForClassSession(ctx.finance, {
      classSessionId,
      studentId: STUDENT_ID,
      createdByUserId: ACTOR,
    });
    const payment = await createPayment(ctx.finance, {
      chargeId: charge.id,
      provider: 'MERCADOPAGO',
      idempotencyKey: 'class-refund-regression',
    });
    await succeedPayment(ctx.finance, payment.id);

    const result = await confirmTotalRefund(ctx.finance, {
      paymentId: payment.id,
    });
    expect(result.originalAllocation).not.toBeNull();
    expect(result.reversalAllocation?.kind).toBe('REVERSAL');
    expect(result.reversalAllocation?.amountMinor).toBe(-10000n);
    expect(ctx.scopes.get(STUDENT_ID)).toBe('MEMBERSHIP_ONLY');
  });

  it('still requires an ORIGINAL allocation for class payments', async () => {
    const ctx = setup();
    const classSessionId = randomUUID();
    ctx.finance.seedClassSession({
      classSessionId,
      groupId: randomUUID(),
      courseId: randomUUID(),
      serviceType: 'ONE_TO_ONE_60',
      teacherId: randomUUID(),
      courseAmountMinor: 10000n,
      courseCurrency: 'ARS',
      studentEnrolled: true,
      studentId: STUDENT_ID,
    });
    const charge = await createChargeForClassSession(ctx.finance, {
      classSessionId,
      studentId: STUDENT_ID,
      createdByUserId: ACTOR,
    });
    const payment = await createPayment(ctx.finance, {
      chargeId: charge.id,
      provider: 'MERCADOPAGO',
      idempotencyKey: 'class-refund-no-original',
    });
    await succeedPayment(ctx.finance, payment.id);

    // Simulate a legacy class Payment whose ORIGINAL allocation is missing.
    const withoutOriginal = {
      ...ctx.finance,
      runInTransaction: <T>(fn: (tx: typeof ctx.finance) => Promise<T>) =>
        ctx.finance.runInTransaction((tx) =>
          fn({
            ...tx,
            findAllocationByPaymentAndKind: async (
              paymentId: string,
              kind: 'ORIGINAL' | 'REVERSAL',
            ) =>
              kind === 'ORIGINAL'
                ? null
                : tx.findAllocationByPaymentAndKind(paymentId, kind),
          } as typeof ctx.finance),
        ),
    } as typeof ctx.finance;

    await expect(
      confirmTotalRefund(withoutOriginal, { paymentId: payment.id }),
    ).rejects.toBeInstanceOf(FinanceValidationError);
    expect((await ctx.finance.findPaymentById(payment.id))?.status).toBe(
      'SUCCEEDED',
    );
  });
});

describe('lapseSubscriptionToMembershipOnly', () => {
  it('expires an ACTIVE subscription, limits the student and allows reactivation', async () => {
    const ctx = setup();
    const monthly = await planByCode(ctx.plans, 'monthly');
    const first = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: monthly.id,
      actorUserId: ACTOR,
    });
    const payment = await createPayment(ctx.finance, {
      chargeId: first.charge.id,
      provider: 'STRIPE',
      idempotencyKey: 'mem-lapse-1',
    });
    await succeedPayment(ctx.finance, payment.id);
    expect(ctx.scopes.get(STUDENT_ID)).toBe('FULL');

    const lapsed = await lapseSubscriptionToMembershipOnly(
      ctx.ports,
      first.subscription.id,
    );
    expect(lapsed.status).toBe('EXPIRED');
    expect(ctx.scopes.get(STUDENT_ID)).toBe('MEMBERSHIP_ONLY');
    expect(
      (await getStudentMembershipState(ctx.deps, STUDENT_ID)).subscription
        ?.status,
    ).toBe('EXPIRED');

    // «Reactivar»: a fresh contract; access only returns once it is paid.
    const second = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: monthly.id,
      actorUserId: ACTOR,
    });
    expect(second.created).toBe(true);
    expect(second.subscription.id).not.toBe(first.subscription.id);
    expect(ctx.scopes.get(STUDENT_ID)).toBe('MEMBERSHIP_ONLY');
    const payment2 = await createPayment(ctx.finance, {
      chargeId: second.charge.id,
      provider: 'STRIPE',
      idempotencyKey: 'mem-lapse-2',
    });
    await succeedPayment(ctx.finance, payment2.id);
    expect(ctx.scopes.get(STUDENT_ID)).toBe('FULL');
  });

  it('only lapses ACTIVE or PAST_DUE subscriptions', async () => {
    const ctx = setup();
    const monthly = await planByCode(ctx.plans, 'monthly');
    const { subscription } = await checkoutMembership(ctx.deps, {
      studentId: STUDENT_ID,
      planId: monthly.id,
      actorUserId: ACTOR,
    });
    await expect(
      lapseSubscriptionToMembershipOnly(ctx.ports, subscription.id),
    ).rejects.toBeInstanceOf(MembershipConflictError);
  });
});

describe('lapseExpiredMemberships (MEM-05b)', () => {
  const NOW = new Date('2027-01-15T12:00:00Z');

  async function activeSubscription(
    ctx: ReturnType<typeof setup>,
    studentId: string,
    periodEnd: Date | null,
    key: string,
  ) {
    const monthly = await planByCode(ctx.plans, 'monthly');
    const result = await checkoutMembership(ctx.deps, {
      studentId,
      planId: monthly.id,
      actorUserId: ACTOR,
    });
    const payment = await createPayment(ctx.finance, {
      chargeId: result.charge.id,
      provider: 'STRIPE',
      idempotencyKey: key,
    });
    await succeedPayment(ctx.finance, payment.id);
    await ctx.store.updateSubscription(result.subscription.id, {
      currentPeriodEnd: periodEnd,
    });
    return result.subscription.id;
  }

  it('lapses only ended periods; in-period ACTIVE rows stay untouched', async () => {
    const ctx = setup();
    const expiredId = await activeSubscription(
      ctx,
      STUDENT_ID,
      new Date('2027-01-15T11:59:59Z'),
      'lapse-batch-1',
    );
    const liveId = await activeSubscription(
      ctx,
      OTHER_STUDENT_ID,
      new Date('2027-01-15T12:00:01Z'),
      'lapse-batch-2',
    );

    const result = await lapseExpiredMemberships(
      { ...ctx.ports, subscriptions: ctx.store },
      NOW,
    );
    expect(result).toEqual({ lapsed: 1, subscriptionIds: [expiredId] });
    expect((await ctx.store.findSubscriptionById(expiredId))?.status).toBe(
      'EXPIRED',
    );
    expect(ctx.scopes.get(STUDENT_ID)).toBe('MEMBERSHIP_ONLY');
    expect((await ctx.store.findSubscriptionById(liveId))?.status).toBe(
      'ACTIVE',
    );
    expect(ctx.scopes.get(OTHER_STUDENT_ID)).toBe('FULL');
  });

  it('treats currentPeriodEnd === now as ended and includes PAST_DUE', async () => {
    const ctx = setup();
    const id = await activeSubscription(ctx, STUDENT_ID, NOW, 'lapse-edge-1');
    await ctx.store.updateSubscription(id, { status: 'PAST_DUE' });

    const result = await lapseExpiredMemberships(
      { ...ctx.ports, subscriptions: ctx.store },
      NOW,
    );
    expect(result.subscriptionIds).toEqual([id]);
    expect((await ctx.store.findSubscriptionById(id))?.status).toBe('EXPIRED');
    expect(ctx.scopes.get(STUDENT_ID)).toBe('MEMBERSHIP_ONLY');
  });

  it('is idempotent and ignores PENDING_PAYMENT, PAUSED and null periods', async () => {
    const ctx = setup();
    const expiredId = await activeSubscription(
      ctx,
      STUDENT_ID,
      new Date('2027-01-01T00:00:00Z'),
      'lapse-idem-1',
    );
    const pausedId = await activeSubscription(
      ctx,
      OTHER_STUDENT_ID,
      new Date('2027-01-01T00:00:00Z'),
      'lapse-idem-2',
    );
    await ctx.store.updateSubscription(pausedId, { status: 'PAUSED' });
    const monthly = await planByCode(ctx.plans, 'monthly');
    const pending = await checkoutMembership(ctx.deps, {
      studentId: randomUUID(),
      planId: monthly.id,
      actorUserId: ACTOR,
    });

    const ports = { ...ctx.ports, subscriptions: ctx.store };
    const first = await lapseExpiredMemberships(ports, NOW);
    expect(first.subscriptionIds).toEqual([expiredId]);
    const second = await lapseExpiredMemberships(ports, NOW);
    expect(second).toEqual({ lapsed: 0, subscriptionIds: [] });
    expect((await ctx.store.findSubscriptionById(pausedId))?.status).toBe(
      'PAUSED',
    );
    expect(
      (await ctx.store.findSubscriptionById(pending.subscription.id))?.status,
    ).toBe('PENDING_PAYMENT');
  });

  it('skips a subscription renewed after it was listed', async () => {
    const ctx = setup();
    const id = await activeSubscription(
      ctx,
      STUDENT_ID,
      new Date('2027-01-01T00:00:00Z'),
      'lapse-race-1',
    );
    const racing = {
      ...ctx.store,
      listSubscriptionsDueForLapse: async (at: Date) => {
        const rows = await ctx.store.listSubscriptionsDueForLapse(at);
        // A renewal payment lands between the listing and the lapse.
        await ctx.store.updateSubscription(id, {
          currentPeriodEnd: new Date('2027-03-01T00:00:00Z'),
        });
        return rows;
      },
    };
    const result = await lapseExpiredMemberships(
      { ...ctx.ports, subscriptions: racing },
      NOW,
    );
    expect(result.lapsed).toBe(0);
    expect((await ctx.store.findSubscriptionById(id))?.status).toBe('ACTIVE');
    expect(ctx.scopes.get(STUDENT_ID)).toBe('FULL');
  });
});
