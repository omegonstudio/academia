import { describe, expect, it } from 'vitest'
import type { StudentMembershipResponse } from '@academia/shared'
import {
  formatMembershipDate,
  receiptPanelMode,
  RECEIPT_ACCEPT,
  SUBMISSION_STATUS_LABELS,
  validateReceiptFile,
  membershipCtaLabel,
  membershipCtaMode,
} from './student-membership'

const subscription = (
  status: NonNullable<StudentMembershipResponse['subscription']>['status'],
) =>
  ({ status }) as NonNullable<StudentMembershipResponse['subscription']>
const charge = {} as NonNullable<StudentMembershipResponse['openCharge']>

describe('membershipCtaMode', () => {
  it('offers «Contratar» to a FULL student without a contract', () => {
    const mode = membershipCtaMode({
      accessScope: 'FULL',
      subscription: null,
      openCharge: null,
    })
    expect(mode).toBe('subscribe')
    expect(membershipCtaLabel(mode)).toBe('Contratar')
  })

  it('emphasises «Reactivar» for MEMBERSHIP_ONLY students', () => {
    const mode = membershipCtaMode({
      accessScope: 'MEMBERSHIP_ONLY',
      subscription: subscription('EXPIRED'),
      openCharge: null,
    })
    expect(mode).toBe('reactivate')
    expect(membershipCtaLabel(mode)).toBe('Reactivar')
  })

  it('keeps a pending contract payable (CTA by scope) and hides the CTA when ACTIVE', () => {
    expect(
      membershipCtaMode({
        accessScope: 'MEMBERSHIP_ONLY',
        subscription: subscription('PENDING_PAYMENT'),
        openCharge: charge,
      }),
    ).toBe('reactivate')
    expect(
      membershipCtaMode({
        accessScope: 'FULL',
        subscription: subscription('ACTIVE'),
        openCharge: null,
      }),
    ).toBe('none')
    expect(membershipCtaLabel('none')).toBeNull()
  })

  it('resumes payment for a PAST_DUE contract with an open charge', () => {
    expect(
      membershipCtaMode({
        accessScope: 'MEMBERSHIP_ONLY',
        subscription: subscription('PAST_DUE'),
        openCharge: charge,
      }),
    ).toBe('resume')
  })
})

describe('formatMembershipDate', () => {
  it('formats ISO dates and tolerates null/invalid', () => {
    expect(formatMembershipDate(null)).toBeNull()
    expect(formatMembershipDate('nope')).toBeNull()
    expect(formatMembershipDate('2027-01-15T00:00:00.000Z')).toContain('2027')
  })
})

describe('receiptPanelMode (MEM-05d)', () => {
  const row = (
    over: Partial<import('@academia/shared').PaymentSubmission>,
  ) =>
    ({
      id: 's1',
      chargeId: 'c1',
      status: 'SUBMITTED',
      hasReceipt: false,
      createdAt: '2026-01-01T00:00:00.000Z',
      ...over,
    }) as import('@academia/shared').PaymentSubmission

  it('shows the form when there is nothing live for the charge', () => {
    expect(receiptPanelMode([], 'c1').mode).toBe('form')
    expect(receiptPanelMode([row({ status: 'REJECTED' })], 'c1').mode).toBe('form')
    expect(receiptPanelMode([row({ chargeId: 'other' })], 'c1').mode).toBe('form')
  })

  it('asks for the file when the submission has none, then waits for review', () => {
    expect(receiptPanelMode([row({})], 'c1').mode).toBe('attach')
    expect(receiptPanelMode([row({ hasReceipt: true })], 'c1').mode).toBe('review')
    expect(
      receiptPanelMode([row({ status: 'UNDER_REVIEW', hasReceipt: true })], 'c1')
        .mode,
    ).toBe('review')
  })

  it('reopens the form on NEEDS_CORRECTION', () => {
    expect(
      receiptPanelMode([row({ status: 'NEEDS_CORRECTION', hasReceipt: true })], 'c1')
        .mode,
    ).toBe('form')
  })
})

describe('validateReceiptFile', () => {
  it('requires an allowed type and size', () => {
    expect(validateReceiptFile(null)).not.toBeNull()
    expect(
      validateReceiptFile(new File(['x'], 'a.exe', { type: 'application/zip' })),
    ).not.toBeNull()
    expect(
      validateReceiptFile(new File(['x'], 'a.pdf', { type: 'application/pdf' })),
    ).toBeNull()
  })
})

describe('receipt constants', () => {
  it('labels every submission status in Spanish and accepts PDF/images only', () => {
    expect(Object.keys(SUBMISSION_STATUS_LABELS).sort()).toEqual(
      ['APPROVED', 'NEEDS_CORRECTION', 'REJECTED', 'SUBMITTED', 'UNDER_REVIEW'],
    )
    expect(RECEIPT_ACCEPT.split(',')).toEqual([
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
    ])
  })

  it('rejects files over 5 MB', () => {
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'a.pdf', {
      type: 'application/pdf',
    })
    expect(validateReceiptFile(big)).toContain('5 MB')
  })
})
