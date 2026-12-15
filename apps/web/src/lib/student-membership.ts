import type {
  MembershipSubscriptionStatus,
  PaymentSubmission,
  PaymentSubmissionStatus,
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

export const SUBMISSION_STATUS_LABELS: Record<PaymentSubmissionStatus, string> = {
  SUBMITTED: 'Enviado',
  UNDER_REVIEW: 'En revisión',
  NEEDS_CORRECTION: 'Requiere corrección',
  APPROVED: 'Aprobado',
  REJECTED: 'Rechazado',
}

export const RECEIPT_ACCEPT = 'application/pdf,image/jpeg,image/png,image/webp'
export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024

/**
 * Receipt UI state for the OPEN membership charge, from its submissions:
 * - `form`: nothing pending (or staff asked for a correction) → transfer form
 *   that creates a new submission.
 * - `attach`: a submission exists without file yet → upload the file.
 * - `review`: file sent, waiting for staff.
 */
export type ReceiptPanelMode = 'form' | 'attach' | 'review'

export function receiptPanelMode(
  submissions: readonly PaymentSubmission[],
  chargeId: string,
): { mode: ReceiptPanelMode; submission: PaymentSubmission | null } {
  const live = submissions
    .filter((row) => row.chargeId === chargeId && row.status !== 'REJECTED')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  if (!live) return { mode: 'form', submission: null }
  if (live.status === 'NEEDS_CORRECTION') {
    return { mode: 'form', submission: live }
  }
  if (live.status === 'SUBMITTED' && !live.hasReceipt) {
    return { mode: 'attach', submission: live }
  }
  return { mode: 'review', submission: live }
}

/** Client-side pre-check only; the backend re-validates MIME, size and bytes. */
export function validateReceiptFile(file: File | null): string | null {
  if (!file) return 'Elegí el archivo del comprobante.'
  if (!RECEIPT_ACCEPT.split(',').includes(file.type)) {
    return 'El comprobante debe ser PDF, JPG, PNG o WebP.'
  }
  if (file.size > RECEIPT_MAX_BYTES) {
    return 'El comprobante no puede superar los 5 MB.'
  }
  return null
}
