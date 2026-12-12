import {
  FinanceConflictError,
  FinanceNotFoundError,
  FinanceValidationError,
} from './finance-errors.js';
import type { FinanceStore } from './finance-store.js';
import type {
  PaymentRecord,
  RefundRecord,
  RevenueAllocationRecord,
} from './finance-types.js';
import { assertPaymentTransition } from './payment-transitions.js';

export interface ConfirmTotalRefundResult {
  refund: RefundRecord;
  payment: PaymentRecord;
  /**
   * `null` for membership Payments (`charge.subscriptionId` set): they never
   * have a RevenueAllocation (academy-retained, #65), so there is nothing to
   * reverse (MEM-05c).
   */
  originalAllocation: RevenueAllocationRecord | null;
  reversalAllocation: RevenueAllocationRecord | null;
}

/**
 * Total refund only.
 *
 * - Class / enrollment Payments: Refund + REVERSAL allocation (negative
 *   minors) and Payment → REFUNDED. ORIGINAL allocation is left intact and is
 *   required.
 * - Membership Payments (`charge.subscriptionId`, MEM-05c): Refund +
 *   Payment → REFUNDED, no allocation at all. In the same transaction the
 *   subscription becomes CANCELLED and `Student.accessScope` returns to
 *   MEMBERSHIP_ONLY (same commercial shell as a lapse).
 *
 * The 7-day refund policy shown in the UI is not enforced here (staff decide;
 * see TODO MEM-05c).
 */
export async function confirmTotalRefund(
  store: FinanceStore,
  input: {
    paymentId: string;
    reason?: string | null;
    createdByUserId?: string | null;
  },
): Promise<ConfirmTotalRefundResult> {
  return store.runInTransaction(async (tx) => {
    const payment = await tx.findPaymentById(input.paymentId);
    if (!payment) throw new FinanceNotFoundError('Payment not found.');
    assertPaymentTransition(payment.status, 'REFUNDED');

    const existingRefund = await tx.findRefundByPaymentId(payment.id);
    if (existingRefund) {
      throw new FinanceConflictError('Payment already has a Refund.');
    }

    const charge = await tx.findChargeById(payment.chargeId);
    if (!charge) throw new FinanceNotFoundError('Charge not found.');

    if (charge.subscriptionId) {
      const refund = await tx.createRefund({
        paymentId: payment.id,
        amountMinor: payment.amountMinor,
        currency: payment.currency,
        reason: input.reason ?? null,
        createdByUserId: input.createdByUserId ?? null,
      });
      const updatedPayment = await tx.updatePaymentStatus(
        payment.id,
        'REFUNDED',
      );
      await tx.revokeMembershipForCharge(charge);
      return {
        refund,
        payment: updatedPayment,
        originalAllocation: null,
        reversalAllocation: null,
      };
    }

    const existingReversal = await tx.findAllocationByPaymentAndKind(
      payment.id,
      'REVERSAL',
    );
    if (existingReversal) {
      throw new FinanceConflictError(
        'REVERSAL RevenueAllocation already exists for this Payment.',
      );
    }

    const original = await tx.findAllocationByPaymentAndKind(
      payment.id,
      'ORIGINAL',
    );
    if (!original) {
      throw new FinanceValidationError(
        'Cannot refund Payment without ORIGINAL RevenueAllocation.',
      );
    }

    const refund = await tx.createRefund({
      paymentId: payment.id,
      amountMinor: payment.amountMinor,
      currency: payment.currency,
      reason: input.reason ?? null,
      createdByUserId: input.createdByUserId ?? null,
    });

    const updatedPayment = await tx.updatePaymentStatus(payment.id, 'REFUNDED');

    const reversal = await tx.createAllocation({
      paymentId: payment.id,
      chargeId: original.chargeId,
      studentId: original.studentId,
      teacherId: original.teacherId,
      courseId: original.courseId,
      groupId: original.groupId,
      kind: 'REVERSAL',
      amountMinor: -original.amountMinor,
      currency: original.currency,
      academyPercentage: original.academyPercentage,
      academyAmountMinor: -original.academyAmountMinor,
      teacherAmountMinor: -original.teacherAmountMinor,
      refundId: refund.id,
    });

    return {
      refund,
      payment: updatedPayment,
      originalAllocation: original,
      reversalAllocation: reversal,
    };
  });
}
