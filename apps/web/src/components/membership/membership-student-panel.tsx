'use client'

import type { StudentMembershipResponse } from '@academia/shared'
import { Alert, Badge, Button } from '@/components/ui/primitives'
import {
  formatMembershipDate,
  MEMBERSHIP_PAYMENT_CONFIRMING_MESSAGE,
  MEMBERSHIP_STATUS_LABELS,
  membershipCtaLabel,
  type MembershipCtaMode,
} from '@/lib/student-membership'
import { formatMembershipPrice } from '@/lib/membership-plans'
import { minorToMajor } from '@/lib/membership-catalog'
import type { MembershipPlan } from '@/lib/membership-plans'

type MembershipStudentPanelProps = {
  state: StudentMembershipResponse
  mode: MembershipCtaMode
  selectedPlan: MembershipPlan | null
  busy: boolean
  error: string | null
  /** `?paid=1` came back from the provider but the backend has not confirmed. */
  confirming: boolean
  onCheckout: () => void
  onRefresh: () => void
}

/**
 * Student-only block: current contract state + CTA. Success copy is shown only
 * when the backend reports an ACTIVE subscription (never on plan selection).
 */
export function MembershipStudentPanel({
  state,
  mode,
  selectedPlan,
  busy,
  error,
  confirming,
  onCheckout,
  onRefresh,
}: MembershipStudentPanelProps) {
  const { subscription } = state
  const label = membershipCtaLabel(mode)
  const periodEnd = formatMembershipDate(subscription?.currentPeriodEnd ?? null)
  const canSubmit =
    mode === 'resume'
      ? subscription !== null
      : selectedPlan !== null && selectedPlan.planId !== undefined

  return (
    <section
      aria-labelledby="membership-student-heading"
      className="mb-8 rounded-2xl border border-border bg-surface p-6"
      data-testid="membership-student-panel"
    >
      <h2
        id="membership-student-heading"
        className="text-lg font-semibold tracking-tight"
      >
        Tu membresía
      </h2>

      {subscription ? (
        <div className="mt-3 space-y-1 text-sm">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{subscription.planName}</span>
            <Badge tone={subscription.status === 'ACTIVE' ? 'success' : 'warning'}>
              {MEMBERSHIP_STATUS_LABELS[subscription.status]}
            </Badge>
          </p>
          <p className="text-muted-foreground">
            {formatMembershipPrice(
              minorToMajor(subscription.amountMinor),
              subscription.currency,
            )}{' '}
            · precio fijado al contratar
          </p>
          {subscription.status === 'ACTIVE' && periodEnd ? (
            <p className="text-muted-foreground">Vigente hasta el {periodEnd}.</p>
          ) : null}
          {subscription.status === 'PENDING_PAYMENT' ? (
            <p className="text-muted-foreground">
              Tu acceso se activa cuando se confirme el pago.
            </p>
          ) : null}
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          {state.accessScope === 'MEMBERSHIP_ONLY'
            ? 'No tenés una membresía activa. Elegí un plan y reactivá tu acceso.'
            : 'Todavía no contrataste Nivel Plata. Elegí un plan para empezar.'}
        </p>
      )}

      {subscription?.status === 'ACTIVE' && state.accessScope === 'FULL' ? (
        <div className="mt-4" data-testid="membership-active-notice">
          <Alert tone="success">Tu membresía está activa.</Alert>
        </div>
      ) : null}

      {confirming ? (
        <div className="mt-4" data-testid="membership-confirming">
          <Alert tone="info">{MEMBERSHIP_PAYMENT_CONFIRMING_MESSAGE}</Alert>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={onRefresh}
            disabled={busy}
          >
            Actualizar estado
          </Button>
        </div>
      ) : null}

      {error ? (
        <div className="mt-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}

      {label ? (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            onClick={onCheckout}
            disabled={busy || !canSubmit}
            aria-busy={busy}
          >
            {busy ? 'Procesando…' : label}
            {mode !== 'resume' && selectedPlan ? ` · ${selectedPlan.name}` : ''}
          </Button>
          {mode !== 'resume' && !selectedPlan ? (
            <p className="text-sm text-muted-foreground" id="membership-cta-hint">
              Elegí un plan para continuar.
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
