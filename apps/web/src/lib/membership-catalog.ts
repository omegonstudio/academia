import {
  MEMBERSHIP_HIGHLIGHT_MAX_LENGTH,
  MEMBERSHIP_HIGHLIGHTS_MAX_ITEMS,
  MEMBERSHIP_PLAN_CODE_PATTERN,
  MEMBERSHIP_PLAN_NAME_MAX_LENGTH,
  type CreateMembershipPlanRequest,
  type MembershipPlan as ApiMembershipPlan,
} from '@academia/shared';
import type {
  MembershipBillingPeriod,
  MembershipPlan,
} from './membership-plans';

/**
 * Adapters between the API catalog (minor-unit strings, DECISIONS #65) and
 * the Nivel Plata UI model (major-unit numbers, display only).
 */

const PERIOD_MAP: Record<ApiMembershipPlan['billingPeriod'], MembershipBillingPeriod> =
  {
    MONTH: 'month',
    QUARTER: 'quarter',
    YEAR: 'year',
  };

export const MEMBERSHIP_PERIOD_LABELS: Record<
  ApiMembershipPlan['billingPeriod'],
  string
> = {
  MONTH: 'Mensual',
  QUARTER: 'Trimestral',
  YEAR: 'Anual',
};

/** Minor units (string) → major units, for display only (never for writes). */
export function minorToMajor(minor: string): number {
  return Number(minor) / 100;
}

/** Minor units → editable decimal text, e.g. "3100" → "31,00". Exact. */
export function minorToInput(minor: string): string {
  const padded = minor.padStart(3, '0');
  return `${padded.slice(0, -2)},${padded.slice(-2)}`;
}

/**
 * Editable decimal text → minor units string, or null when invalid.
 * Accepts "31", "31,5", "31.50"; rejects negatives, 3+ decimals and zero.
 */
export function parseAmountInputToMinor(raw: string): string | null {
  const match = /^(\d{1,10})(?:[.,](\d{1,2}))?$/.exec(raw.trim());
  if (!match) return null;
  const whole = match[1]!;
  const fraction = (match[2] ?? '').padEnd(2, '0');
  const minor = BigInt(`${whole}${fraction}`);
  return minor > 0n ? minor.toString(10) : null;
}

export function apiPlanToUiPlan(plan: ApiMembershipPlan): MembershipPlan {
  return {
    id: plan.code,
    planId: plan.id,
    name: plan.name,
    price: minorToMajor(plan.amountMinor),
    currency: plan.currency,
    billingPeriod: PERIOD_MAP[plan.billingPeriod],
    ...(plan.monthlyEquivalentMinor !== null
      ? { monthlyEquivalent: minorToMajor(plan.monthlyEquivalentMinor) }
      : {}),
    ...(plan.savingsPercent !== null
      ? { savingsPercent: plan.savingsPercent }
      : {}),
    highlighted: plan.isRecommended,
    highlights: plan.highlights,
  };
}

export type CreatePlanForm = {
  code: string
  name: string
  billingPeriod: ApiMembershipPlan['billingPeriod']
  price: string
  monthlyEquivalent: string
  savingsPercent: string
  highlights: string
  isRecommended: boolean
}

export type CreatePlanErrors = Partial<Record<keyof CreatePlanForm, string>>

export const EMPTY_CREATE_PLAN_FORM: CreatePlanForm = {
  code: '',
  name: '',
  billingPeriod: 'MONTH',
  price: '',
  monthlyEquivalent: '',
  savingsPercent: '',
  highlights: '',
  isRecommended: false,
}

/**
 * Create-plan form → POST body (money as exact minor-unit strings) or field
 * errors in Spanish. Mirrors the server rules; the server remains the authority.
 */
export function buildCreatePlanRequest(
  form: CreatePlanForm,
): { body: CreateMembershipPlanRequest } | { errors: CreatePlanErrors } {
  const errors: CreatePlanErrors = {}

  const code = form.code.trim()
  if (!MEMBERSHIP_PLAN_CODE_PATTERN.test(code)) {
    errors.code =
      'Usá minúsculas, números, «-» o «_» (2-32 caracteres, empieza con letra).'
  }

  const name = form.name.trim()
  if (name.length === 0 || name.length > MEMBERSHIP_PLAN_NAME_MAX_LENGTH) {
    errors.name = `Ingresá un nombre de hasta ${MEMBERSHIP_PLAN_NAME_MAX_LENGTH} caracteres.`
  }

  const amountMinor = parseAmountInputToMinor(form.price)
  if (!amountMinor) {
    errors.price = 'Ingresá un precio mayor a 0 (ej. 31,00).'
  }

  const isMonthly = form.billingPeriod === 'MONTH'
  let monthlyEquivalentMinor: string | null = null
  let savingsPercent: number | null = null

  if (!isMonthly) {
    if (form.monthlyEquivalent.trim() !== '') {
      monthlyEquivalentMinor = parseAmountInputToMinor(form.monthlyEquivalent)
      if (!monthlyEquivalentMinor) {
        errors.monthlyEquivalent = 'Ingresá un monto válido (ej. 17,05).'
      } else if (amountMinor && BigInt(monthlyEquivalentMinor) > BigInt(amountMinor)) {
        errors.monthlyEquivalent = 'No puede superar el precio del período.'
      }
    }
    if (form.savingsPercent.trim() !== '') {
      const text = form.savingsPercent.trim()
      if (!/^\d{1,3}$/.test(text) || Number(text) > 100) {
        errors.savingsPercent = 'Ingresá un entero entre 0 y 100.'
      } else {
        savingsPercent = Number(text)
      }
    }
  }

  const highlights = form.highlights
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
  if (
    highlights.length > MEMBERSHIP_HIGHLIGHTS_MAX_ITEMS ||
    highlights.some((line) => line.length > MEMBERSHIP_HIGHLIGHT_MAX_LENGTH)
  ) {
    errors.highlights = `Hasta ${MEMBERSHIP_HIGHLIGHTS_MAX_ITEMS} líneas de ${MEMBERSHIP_HIGHLIGHT_MAX_LENGTH} caracteres.`
  }

  if (Object.keys(errors).length > 0 || !amountMinor) return { errors }

  return {
    body: {
      code,
      name,
      billingPeriod: form.billingPeriod,
      amountMinor,
      ...(isMonthly ? {} : { monthlyEquivalentMinor, savingsPercent }),
      highlights,
      isRecommended: form.isRecommended,
    },
  }
}
