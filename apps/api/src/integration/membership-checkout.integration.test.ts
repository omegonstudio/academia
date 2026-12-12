import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createFinanceStore } from '../domain/finance/prisma-finance-store.js';
import {
  createPayment,
  succeedPayment,
} from '../domain/finance/payment-service.js';
import { checkoutMembership } from '../domain/membership/membership-checkout.js';
import { MembershipNotFoundError } from '../domain/membership/membership-errors.js';
import { createPrismaMembershipStore } from '../domain/membership/prisma-membership-store.js';
import { createPrismaClient, type Database } from '../lib/prisma.js';
import { hashPassword } from '../lib/password.js';

const DATABASE_URL = process.env['DATABASE_URL'];

if (!DATABASE_URL) {
  throw new Error(
    'DATABASE_URL is required for the integration suite. Run it through ' +
      'scripts/test-integration.sh or set the variable explicitly.',
  );
}

const PREFIX = 'membership-integration';
const PLAN_CODE = 'mem-int-test';

describe('membership checkout integration (S11-MEM-05)', () => {
  let database: Database;

  beforeAll(() => {
    database = createPrismaClient(DATABASE_URL);
  });

  afterAll(async () => {
    await cleanup();
    await database.$disconnect();
  });

  beforeEach(async () => {
    await cleanup();
  });

  async function cleanup() {
    const studentFilter = { student: { user: { email: { startsWith: PREFIX } } } };
    await database.payment.deleteMany({ where: studentFilter });
    await database.charge.deleteMany({ where: studentFilter });
    await database.membershipSubscription.deleteMany({ where: studentFilter });
    await database.membershipPlan.deleteMany({ where: { code: PLAN_CODE } });
    await database.student.deleteMany({
      where: { user: { email: { startsWith: PREFIX } } },
    });
    await database.user.deleteMany({ where: { email: { startsWith: PREFIX } } });
  }

  async function seed() {
    const user = await database.user.create({
      data: {
        email: `${PREFIX}-student@academia.test`,
        name: 'Membership Student',
        passwordHash: await hashPassword('irrelevant-password-12'),
        role: 'STUDENT',
        isActive: true,
        student: {
          create: {
            firstName: 'Mem',
            lastName: 'Student',
            level: 'A1',
            isActive: true,
            accessScope: 'MEMBERSHIP_ONLY',
          },
        },
      },
      include: { student: true },
    });
    const store = createPrismaMembershipStore(database);
    const plan = await store.create({
      code: PLAN_CODE,
      name: 'Integración',
      billingPeriod: 'MONTH',
      amountMinor: 3100n,
      currency: 'EUR',
      monthlyEquivalentMinor: null,
      savingsPercent: null,
      highlights: ['Uno'],
      isRecommended: false,
      sortOrder: 99,
      isActive: true,
    });
    const finance = createFinanceStore(database);
    const deps = {
      plans: {
        getById: async (id: string) => {
          const found = await store.findById(id);
          if (!found) throw new MembershipNotFoundError('plan');
          return found;
        },
      },
      subscriptions: store,
      finance,
    };
    return { user, student: user.student!, plan, store, finance, deps };
  }

  it('activates the subscription + FULL scope atomically, with no allocation', async () => {
    const { user, student, plan, store, finance, deps } = await seed();
    const { subscription, charge } = await checkoutMembership(deps, {
      studentId: student.id,
      planId: plan.id,
      actorUserId: user.id,
    });
    expect(charge.subscriptionId).toBe(subscription.id);
    expect(charge.amountMinor).toBe(3100n);

    // Idempotent re-checkout returns the same pending contract.
    const again = await checkoutMembership(deps, {
      studentId: student.id,
      planId: plan.id,
      actorUserId: user.id,
    });
    expect(again.subscription.id).toBe(subscription.id);
    expect(again.charge.id).toBe(charge.id);

    const payment = await createPayment(finance, {
      chargeId: charge.id,
      provider: 'STRIPE',
      idempotencyKey: `${PREFIX}-pay-1`,
    });
    const result = await succeedPayment(finance, payment.id);
    expect(result.allocation).toBeNull();

    const active = await store.findSubscriptionById(subscription.id);
    expect(active?.status).toBe('ACTIVE');
    expect(active?.currentPeriodEnd).toBeInstanceOf(Date);
    const row = await database.student.findUnique({ where: { id: student.id } });
    expect(row?.accessScope).toBe('FULL');
    expect(
      await database.revenueAllocation.count({
        where: { chargeId: charge.id },
      }),
    ).toBe(0);
  });

  it('rolls the payment back when activation fails', async () => {
    const { user, student, plan, store, finance, deps } = await seed();
    const { subscription, charge } = await checkoutMembership(deps, {
      studentId: student.id,
      planId: plan.id,
      actorUserId: user.id,
    });
    await store.updateSubscription(subscription.id, { status: 'CANCELLED' });
    const payment = await createPayment(finance, {
      chargeId: charge.id,
      provider: 'STRIPE',
      idempotencyKey: `${PREFIX}-pay-2`,
    });
    await expect(succeedPayment(finance, payment.id)).rejects.toBeTruthy();

    expect((await finance.findPaymentById(payment.id))?.status).toBe('PENDING');
    expect((await finance.findChargeById(charge.id))?.status).toBe('OPEN');
    const row = await database.student.findUnique({ where: { id: student.id } });
    expect(row?.accessScope).toBe('MEMBERSHIP_ONLY');
  });
});
