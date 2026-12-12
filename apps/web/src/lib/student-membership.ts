import type {
  MembershipSubscriptionStatus,
  StudentMembershipResponse,
} from '@academia/shared'

/**
 * Presentation helpers for the student membership page (S11-MEM-05).
 * The backend remains the authority: nothing here grants access.
 */

export const MEMBERSHIP_STATUS_LABELS: Record<
  MembershipSubscriptionStatus,
  string
> = {
  PENDING_PAYMENT: 'Pago pendiente',
  ACTIVE: 'Activa',
  PAST_DUE: 'Pago vencido',
  PAUSED: 'En pausa',
  CANCELLED: 'Cancelada',
  EXPIRED: 'Vencida',
}

export type MembershipCtaMode = 'subscribe' | 'reactivate' | 'resume' | 'none'

/**
 * Primary CTA for the selected plan.
 * - ACTIVE / PAUSED contracts: no self-service change yet (MEM-06).
 * - PAST_DUE with an OPEN charge: resume payment (same plan only).
 * - PENDING_PAYMENT: same as no contract (re-selecting a plan resumes/switches).
 * - MEMBERSHIP_ONLY otherwise: reactivate; FULL otherwise: subscribe.
 */
export function membershipCtaMode(
  state: Pick<StudentMembershipResponse, 'accessScope' | 'subscription' | 'openCharge'>,
): MembershipCtaMode {
  const status = state.subscription?.status
  if (status === 'ACTIVE' || status === 'PAUSED') return 'none'
  if (status === 'PAST_DUE') return state.openCharge ? 'resume' : 'none'
  return state.accessScope === 'MEMBERSHIP_ONLY' ? 'reactivate' : 'subscribe'
}

export function membershipCtaLabel(mode: MembershipCtaMode): string | null {
  if (mode === 'subscribe') return 'Contratar'
  if (mode === 'reactivate') return 'Reactivar'
  if (mode === 'resume') return 'Continuar pago'
  return null
}

export const MEMBERSHIP_PAYMENT_CONFIRMING_MESSAGE =
  'Estamos confirmando tu pago con el proveedor. Tu acceso se activa cuando lo confirme; actualizá en unos instantes.'

export function formatMembershipDate(iso: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(date)
}
