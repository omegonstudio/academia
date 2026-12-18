import {
  DEFAULT_CLASS_CANCELLATION_NOTICE_HOURS,
} from '@academia/shared';
import { cancelCharge } from './charge-service.js';
import type { FinanceStore } from './finance-store.js';
import type { ChargeRecord } from './finance-types.js';

/** Class-session debts (1:1 / private) — not membership package charges. */
export function isClassSessionCharge(charge: ChargeRecord): boolean {
  return charge.classSessionId !== null && charge.subscriptionId === null;
}

/** Package / membership obligation (and future packs). */
export function isPackageCharge(charge: ChargeRecord): boolean {
  return charge.subscriptionId !== null;
}

export async function listOpenClassSessionCharges(
  store: FinanceStore,
  studentId: string,
): Promise<ChargeRecord[]> {
  const open = await store.listCharges({ studentId, status: 'OPEN' });
  return open.filter(isClassSessionCharge);
}

export async function listOpenPackageCharges(
  store: FinanceStore,
  studentId: string,
): Promise<ChargeRecord[]> {
  const open = await store.listCharges({ studentId, status: 'OPEN' });
  return open.filter(isPackageCharge);
}

export async function countOpenClassSessionDebts(
  store: FinanceStore,
  studentId: string,
): Promise<number> {
  return (await listOpenClassSessionCharges(store, studentId)).length;
}

/**
 * STUDENT may see meetingUrl when:
 * - no OPEN package/membership charge, AND
 * - fewer than 2 OPEN class-session charges (0 or 1 allowed).
 */
export async function studentMaySeeMeetingUrl(
  store: FinanceStore,
  studentId: string,
): Promise<boolean> {
  const packages = await listOpenPackageCharges(store, studentId);
  if (packages.length > 0) return false;
  const classDebts = await countOpenClassSessionDebts(store, studentId);
  return classDebts < 2;
}

/** Hard cap: cannot create another class-session Charge while one is OPEN. */
export async function studentCanAcceptNewClassDebt(
  store: FinanceStore,
  studentId: string,
): Promise<boolean> {
  const classDebts = await countOpenClassSessionDebts(store, studentId);
  return classDebts < 1;
}

export type ClassCancellationBillingOutcome =
  | 'charge_cancelled'
  | 'charge_kept'
  | 'no_open_charge'
  | 'skipped';

/**
 * When a class is cancelled (isActive=false / soft-delete):
 * - if startAt − now ≥ noticeHours → cancel OPEN charge (no cobro)
 * - if less notice → keep OPEN charge (se cobra)
 */
export async function applyClassCancellationBilling(
  store: FinanceStore,
  input: {
    classSessionId: string;
    startAt: Date;
    noticeHours?: number;
    now?: Date;
  },
): Promise<ClassCancellationBillingOutcome> {
  const charge = await store.findChargeByClassSessionId(input.classSessionId);
  if (!charge || charge.status !== 'OPEN') {
    return charge ? 'skipped' : 'no_open_charge';
  }

  const noticeHours =
    input.noticeHours ?? DEFAULT_CLASS_CANCELLATION_NOTICE_HOURS;
  const now = input.now ?? new Date();
  const noticeMs = noticeHours * 60 * 60 * 1000;
  const leadMs = input.startAt.getTime() - now.getTime();

  if (leadMs >= noticeMs) {
    try {
      await cancelCharge(store, charge.id);
      return 'charge_cancelled';
    } catch {
      // PENDING/SUCCEEDED payment blocks cancel — keep obligation.
      return 'charge_kept';
    }
  }
  return 'charge_kept';
}
