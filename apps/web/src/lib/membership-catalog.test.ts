import { describe, expect, it } from 'vitest';
import type { MembershipPlan } from '@academia/shared';
import {
  apiPlanToUiPlan,
  minorToInput,
  minorToMajor,
  parseAmountInputToMinor,
} from './membership-catalog.js';

const base: MembershipPlan = {
  id: '00000000-0000-4000-8000-000000000001',
  code: 'quarterly',
  name: 'Trimestral',
  billingPeriod: 'QUARTER',
  amountMinor: '5115',
  currency: 'EUR',
  monthlyEquivalentMinor: '1705',
  savingsPercent: 45,
  highlights: ['Facturación cada 3 meses'],
  isRecommended: false,
  sortOrder: 1,
  isActive: true,
  createdAt: '2026-12-12T00:00:00.000Z',
  updatedAt: '2026-12-12T00:00:00.000Z',
};

describe('membership catalog adapters', () => {
  it('converts minor units without losing cents', () => {
    expect(minorToMajor('5115')).toBe(51.15);
    expect(minorToInput('3100')).toBe('31,00');
    expect(minorToInput('5')).toBe('0,05');
    expect(minorToInput('18600')).toBe('186,00');
  });

  it('parses decimal input into exact minor units', () => {
    expect(parseAmountInputToMinor('31')).toBe('3100');
    expect(parseAmountInputToMinor('51,15')).toBe('5115');
    expect(parseAmountInputToMinor('51.5')).toBe('5150');
    expect(parseAmountInputToMinor(' 0,05 ')).toBe('5');
    expect(parseAmountInputToMinor('0')).toBeNull();
    expect(parseAmountInputToMinor('-3')).toBeNull();
    expect(parseAmountInputToMinor('1,234')).toBeNull();
    expect(parseAmountInputToMinor('abc')).toBeNull();
    expect(parseAmountInputToMinor('')).toBeNull();
  });

  it('maps an API plan to the UI card model', () => {
    expect(apiPlanToUiPlan(base)).toEqual({
      id: 'quarterly',
      planId: '00000000-0000-4000-8000-000000000001',
      name: 'Trimestral',
      price: 51.15,
      currency: 'EUR',
      billingPeriod: 'quarter',
      monthlyEquivalent: 17.05,
      savingsPercent: 45,
      highlighted: false,
      highlights: ['Facturación cada 3 meses'],
    });
    const monthly = apiPlanToUiPlan({
      ...base,
      code: 'monthly',
      billingPeriod: 'MONTH',
      amountMinor: '3100',
      monthlyEquivalentMinor: null,
      savingsPercent: null,
      isRecommended: true,
    });
    expect(monthly.monthlyEquivalent).toBeUndefined();
    expect(monthly.savingsPercent).toBeUndefined();
    expect(monthly.highlighted).toBe(true);
  });
});
