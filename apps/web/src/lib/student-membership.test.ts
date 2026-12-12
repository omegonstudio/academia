import { describe, expect, it } from 'vitest'
import type { StudentMembershipResponse } from '@academia/shared'
import {
  formatMembershipDate,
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
