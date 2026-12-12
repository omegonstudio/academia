import type {
  AccessScope,
  MembershipBillingPeriod,
} from '@academia/shared';
import {
  FinanceConflictError,
  FinanceValidationError,
} from '../finance/finance-errors.js';
import type { FinanceStore } from '../finance/finance-store.js';
import type { ChargeRecord } from '../finance/finance-types.js';
import { MEMBERSHIP_BENEFITS } from './membership-defaults.js';
import {
  MembershipConflictError,
  MembershipValidationError,
} from './membership-errors.js';
import type { MembershipSubscriptionStore } from './membership-store.js';
import type {
  MembershipPlanRecord,
  MembershipSubscriptionRecord,
} from './membership-types.js';

/**
 * Membership checkout + activation (S11-MEM-05, DECISIONS #65/#66).
 *
 * Invariants:
 * - Selecting a plan only creates a PENDING_PAYMENT subscription + OPEN Charge.
 *   It never changes `Student.accessScope`.
 * - Only a SUCCEEDED Payment on a membership Charge activates the subscription
 *   and sets `accessScope=FULL` (see `activateSubscriptionOnPaymentSucceeded`,
 *   called by Finance inside the `succeedPayment` transaction).
 * - Membership Charges carry no teacher / RevenueAllocation (academy-retained).
 */

const PERIOD_MONTHS: Record<MembershipBillingPeriod, number> = {
  MONTH: 1,
  QUARTER: 3,
  YEAR: 12,
};

/** UTC calendar addition; clamps the day (Jan 31 + 1 month → Feb 28/29). */
export function addBillingPeriod(
  from: Date,
  period: MembershipBillingPeriod,
): Date {
  const months = PERIOD_MONTHS[period];
  const result = new Date(from.getTime());
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

function utcDate(value: Date): Date {
  return new Date(
    Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()),
  );
}

export interface PlanSource {
  getById(id: string): Promise<MembershipPlanRecord>;
}

export interface MembershipCheckoutDependencies {
  plans: PlanSource;
  subscriptions: MembershipSubscriptionStore;
  finance: FinanceStore;
  benefits?: readonly string[];
  now?: () => Date;
}

export interface MembershipCheckoutResult {
  subscription: MembershipSubscriptionRecord;
  charge: ChargeRecord;
  /** false when an existing pending/past-due contract was returned. */
  created: boolean;
}

function chargeDescription(planName: string): string {
  return `Membresía Nivel Plata — ${planName}`;
}

async function findOpenCharge(
  finance: FinanceStore,
  subscriptionId: string,
): Promise<ChargeRecord | null> {
  const open = await finance.listCharges({ subscriptionId, status: 'OPEN' });
  return open[0] ?? null;
}

async function createMembershipCharge(
  deps: MembershipCheckoutDependencies,
  subscription: MembershipSubscriptionRecord,
  actorUserId: string,
): Promise<ChargeRecord> {
  const start = utcDate((deps.now ?? (() => new Date()))());
  return deps.finance.createCharge({
    studentId: subscription.studentId,
    amountMinor: subscription.frozenAmountMinor,
    currency: subscription.frozenCurrency,
    courseId: null,
    groupId: null,
    enrollmentId: null,
    classSessionId: null,
    subscriptionId: subscription.id,
    description: chargeDescription(subscription.frozenPlanName),
    createdByUserId: actorUserId,
    periodStart: start,
    periodEnd: addBillingPeriod(start, subscription.frozenBillingPeriod),
  });
}

/**
 * Creates (or idempotently returns) the PENDING_PAYMENT subscription + OPEN
 * Charge for `planId`. The price is frozen from the plan at this moment.
 *
 * - ACTIVE / PAUSED subscription → conflict.
 * - PENDING_PAYMENT, same plan → returns it (re-creating a missing Charge).
 * - PENDING_PAYMENT, other plan → the pending attempt is cancelled (unless a
 *   Payment is already in flight) and replaced.
 * - PAST_DUE, same plan with an OPEN Charge → returns it so it can be paid.
 */
export async function checkoutMembership(
  deps: MembershipCheckoutDependencies,
  input: { studentId: string; planId: string; actorUserId: string },
): Promise<MembershipCheckoutResult> {
  const plan = await deps.plans.getById(input.planId);
  if (!plan.isActive) {
    throw new MembershipValidationError('Membership plan is not available.');
  }

  const existing = await deps.subscriptions.findOpenSubscriptionByStudent(
    input.studentId,
  );

  if (existing) {
    if (existing.status === 'PENDING_PAYMENT') {
      if (existing.planId === plan.id) {
        const charge =
          (await findOpenCharge(deps.finance, existing.id)) ??
          (await createMembershipCharge(deps, existing, input.actorUserId));
        return { subscription: existing, charge, created: false };
      }
      await cancelPendingSubscription(deps, existing);
    } else if (existing.status === 'PAST_DUE' && existing.planId === plan.id) {
      const charge = await findOpenCharge(deps.finance, existing.id);
      if (charge) return { subscription: existing, charge, created: false };
      throw new MembershipConflictError(
        'The subscription is past due and has no open charge to pay.',
      );
    } else {
      throw new MembershipConflictError(
        `The student already has a ${existing.status} membership subscription.`,
      );
    }
  }

  const subscription = await deps.subscriptions.createSubscription({
    studentId: input.studentId,
    planId: plan.id,
    frozenPlanCode: plan.code,
    frozenPlanName: plan.name,
    frozenBillingPeriod: plan.billingPeriod,
    frozenAmountMinor: plan.amountMinor,
    frozenCurrency: plan.currency,
    frozenHighlights: [...plan.highlights],
    frozenBenefits: [...(deps.benefits ?? MEMBERSHIP_BENEFITS)],
  });
  const charge = await createMembershipCharge(
    deps,
    subscription,
    input.actorUserId,
  );
  return { subscription, charge, created: true };
}

async function cancelPendingSubscription(
  deps: MembershipCheckoutDependencies,
  subscription: MembershipSubscriptionRecord,
): Promise<void> {
  const charge = await findOpenCharge(deps.finance, subscription.id);
  if (charge) {
    const payments = await deps.finance.listPayments({ chargeId: charge.id });
    if (
      payments.some((row) => row.status === 'PENDING' || row.status === 'SUCCEEDED')
    ) {
      throw new MembershipConflictError(
        'A payment is already in progress for the pending membership.',
      );
    }
    await deps.finance.updateChargeStatus(charge.id, 'CANCELLED');
  }
  await deps.subscriptions.updateSubscription(subscription.id, {
    status: 'CANCELLED',
    cancelledAt: (deps.now ?? (() => new Date()))(),
  });
}

export interface StudentMembershipState {
  subscription: MembershipSubscriptionRecord | null;
  openCharge: ChargeRecord | null;
}

/**
 * Current contract for the student: the open subscription, or else the most
 * recent one that was ever activated (so a lapsed student sees what expired).
 */
export async function getStudentMembershipState(
  deps: Pick<MembershipCheckoutDependencies, 'subscriptions' | 'finance'>,
  studentId: string,
): Promise<StudentMembershipState> {
  let subscription =
    await deps.subscriptions.findOpenSubscriptionByStudent(studentId);
  if (!subscription) {
    const all = await deps.subscriptions.listSubscriptionsByStudent(studentId);
    subscription = all.find((row) => row.activatedAt !== null) ?? null;
  }
  const openCharge = subscription
    ? await findOpenCharge(deps.finance, subscription.id)
    : null;
  return { subscription, openCharge };
}

export interface MembershipActivationPorts {
  subscriptions: Pick<
    MembershipSubscriptionStore,
    'findSubscriptionById' | 'updateSubscription'
  >;
  setStudentAccessScope(studentId: string, scope: AccessScope): Promise<void>;
}

/**
 * Called by Finance when a Payment on a membership Charge is SUCCEEDED.
 * No-op when the Charge is not a membership Charge. Idempotent for an already
 * ACTIVE subscription (extends the period only for a renewal Charge).
 */
export async function activateSubscriptionOnPaymentSucceeded(
  ports: MembershipActivationPorts,
  charge: Pick<ChargeRecord, 'id' | 'studentId' | 'subscriptionId'>,
  now: Date = new Date(),
): Promise<MembershipSubscriptionRecord | null> {
  if (!charge.subscriptionId) return null;

  const subscription = await ports.subscriptions.findSubscriptionById(
    charge.subscriptionId,
  );
  if (!subscription || subscription.studentId !== charge.studentId) {
    throw new FinanceValidationError(
      'Membership subscription for this Charge was not found.',
    );
  }
  if (subscription.status === 'CANCELLED' || subscription.status === 'EXPIRED') {
    throw new FinanceConflictError(
      `Cannot activate a ${subscription.status} membership subscription.`,
    );
  }

  const isRenewal =
    subscription.status === 'ACTIVE' &&
    subscription.currentPeriodEnd !== null &&
    subscription.currentPeriodEnd.getTime() > now.getTime();
  const periodStart = isRenewal ? subscription.currentPeriodEnd! : now;
  const activated = await ports.subscriptions.updateSubscription(
    subscription.id,
    {
      status: 'ACTIVE',
      activatedAt: subscription.activatedAt ?? now,
      pausedAt: null,
      pausedUntil: null,
      currentPeriodStart: isRenewal
        ? subscription.currentPeriodStart
        : periodStart,
      currentPeriodEnd: addBillingPeriod(
        periodStart,
        subscription.frozenBillingPeriod,
      ),
    },
  );
  if (!activated) {
    throw new FinanceValidationError('Membership subscription not found.');
  }
  await ports.setStudentAccessScope(subscription.studentId, 'FULL');
  return activated;
}

/**
 * Commercial lapse (#66): the student keeps the limited membership shell.
 * Domain helper for the future renewal/lapse job (not scheduled in MEM-05) and
 * for tests. Terminal `EXPIRED` allows a fresh checkout («Reactivar»).
 */
export async function lapseSubscriptionToMembershipOnly(
  ports: MembershipActivationPorts,
  subscriptionId: string,
  status: 'EXPIRED' | 'PAST_DUE' = 'EXPIRED',
): Promise<MembershipSubscriptionRecord> {
  const subscription =
    await ports.subscriptions.findSubscriptionById(subscriptionId);
  if (!subscription) {
    throw new MembershipValidationError('Membership subscription not found.');
  }
  if (subscription.status !== 'ACTIVE' && subscription.status !== 'PAST_DUE') {
    throw new MembershipConflictError(
      `Only ACTIVE or PAST_DUE subscriptions can lapse (got ${subscription.status}).`,
    );
  }
  const updated = await ports.subscriptions.updateSubscription(subscriptionId, {
    status,
  });
  if (!updated) {
    throw new MembershipValidationError('Membership subscription not found.');
  }
  await ports.setStudentAccessScope(subscription.studentId, 'MEMBERSHIP_ONLY');
  return updated;
}

/**
 * Called by Finance when a membership Payment is totally refunded (MEM-05c).
 * No-op when the Charge is not a membership Charge. A live subscription
 * (ACTIVE / PAST_DUE / PAUSED / PENDING_PAYMENT) becomes `CANCELLED` and the
 * student returns to the `MEMBERSHIP_ONLY` shell (same as a lapse). Terminal
 * subscriptions (`CANCELLED` / `EXPIRED`) are left untouched — including the
 * student scope — so refunding an old Payment never downgrades a student who
 * has since re-subscribed. Idempotent.
 */
export async function revokeSubscriptionOnPaymentRefunded(
  ports: MembershipActivationPorts,
  charge: Pick<ChargeRecord, 'id' | 'studentId' | 'subscriptionId'>,
  now: Date = new Date(),
): Promise<MembershipSubscriptionRecord | null> {
  if (!charge.subscriptionId) return null;

  const subscription = await ports.subscriptions.findSubscriptionById(
    charge.subscriptionId,
  );
  if (!subscription || subscription.studentId !== charge.studentId) {
    throw new FinanceValidationError(
      'Membership subscription for this Charge was not found.',
    );
  }
  if (subscription.status === 'CANCELLED' || subscription.status === 'EXPIRED') {
    return subscription;
  }

  const cancelled = await ports.subscriptions.updateSubscription(
    subscription.id,
    {
      status: 'CANCELLED',
      cancelledAt: now,
      pausedAt: null,
      pausedUntil: null,
    },
  );
  if (!cancelled) {
    throw new FinanceValidationError('Membership subscription not found.');
  }
  await ports.setStudentAccessScope(subscription.studentId, 'MEMBERSHIP_ONLY');
  return cancelled;
}

export interface MembershipLapsePorts extends MembershipActivationPorts {
  subscriptions: Pick<
    MembershipSubscriptionStore,
    | 'findSubscriptionById'
    | 'updateSubscription'
    | 'listSubscriptionsDueForLapse'
  >;
  /**
   * Optional: runs one lapse (subscription status + student scope) atomically.
   * Persistent adapters should provide it so a failure can never leave an
   * EXPIRED subscription whose student still has `FULL` access.
   */
  runAtomically?<T>(
    work: (ports: MembershipActivationPorts) => Promise<T>,
  ): Promise<T>;
}

export interface LapseExpiredMembershipsResult {
  lapsed: number;
  subscriptionIds: string[];
}

/**
 * Automatic commercial lapse (MEM-05b, #66): every ACTIVE / PAST_DUE
 * subscription whose `currentPeriodEnd <= now` becomes `EXPIRED` and its
 * student `MEMBERSHIP_ONLY`. Idempotent: lapsed rows are terminal and are no
 * longer returned by `listSubscriptionsDueForLapse`. A row that changed state
 * between the listing and the lapse (concurrent run / payment) is skipped.
 *
 * Not scheduled yet: exposed via `POST /membership/subscriptions/lapse-expired`
 * so a future cron / scheduled job can call it.
 */
export async function lapseExpiredMemberships(
  ports: MembershipLapsePorts,
  now: Date = new Date(),
): Promise<LapseExpiredMembershipsResult> {
  const due = await ports.subscriptions.listSubscriptionsDueForLapse(now);
  const subscriptionIds: string[] = [];

  // Re-reads the row so a renewal payment that landed after the listing wins.
  const lapseIfStillDue = async (
    target: MembershipActivationPorts,
    id: string,
  ): Promise<boolean> => {
    const current = await target.subscriptions.findSubscriptionById(id);
    if (
      !current ||
      current.currentPeriodEnd === null ||
      current.currentPeriodEnd.getTime() > now.getTime()
    ) {
      return false;
    }
    await lapseSubscriptionToMembershipOnly(target, id, 'EXPIRED');
    return true;
  };

  for (const subscription of due) {
    try {
      const lapsed = ports.runAtomically
        ? await ports.runAtomically((tx) =>
            lapseIfStillDue(tx, subscription.id),
          )
        : await lapseIfStillDue(ports, subscription.id);
      if (lapsed) subscriptionIds.push(subscription.id);
    } catch (error) {
      if (
        error instanceof MembershipConflictError ||
        error instanceof MembershipValidationError
      ) {
        continue;
      }
      throw error;
    }
  }
  return { lapsed: subscriptionIds.length, subscriptionIds };
}
