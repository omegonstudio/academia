'use client'

import { useEffect, useState } from 'react'
import type { MembershipPlan } from '@academia/shared'
import { MEMBERSHIP_BILLING_PERIODS } from '@academia/shared'
import { Alert, Button, Field, Input, Select, Textarea } from '@/components/ui/primitives'
import { createMembershipPlanBrowser } from '@/lib/api-browser'
import {
  buildCreatePlanRequest,
  EMPTY_CREATE_PLAN_FORM,
  MEMBERSHIP_PERIOD_LABELS,
  type CreatePlanErrors,
  type CreatePlanForm,
} from '@/lib/membership-catalog'

type MembershipPlanCreateFormProps = {
  /** Called with the created plan after the API confirmed it (HTTP 201). */
  onCreated: (plan: MembershipPlan) => void
  onCancel: () => void
}

/**
 * Minimal «Crear plan» form (S11-MEM-02). SUPER_ADMIN / DIRECTOR only: the
 * parent only renders it for `canEdit`, and the API enforces the role again.
 * Success is shown by the parent only after the backend responds OK.
 */
export function MembershipPlanCreateForm({
  onCreated,
  onCancel,
}: MembershipPlanCreateFormProps) {
  const [form, setForm] = useState<CreatePlanForm>(EMPTY_CREATE_PLAN_FORM)
  const [errors, setErrors] = useState<CreatePlanErrors>({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    // Land keyboard/screen-reader users on the first field when the form opens.
    document.getElementById('membership-new-code')?.focus()
  }, [])

  function patch(next: Partial<CreatePlanForm>) {
    setForm((current) => ({ ...current, ...next }))
  }

  async function submit() {
    if (saving) return
    const built = buildCreatePlanRequest(form)
    if ('errors' in built) {
      setErrors(built.errors)
      setSubmitError('Revisá los campos marcados.')
      const first = Object.keys(built.errors)[0]
      if (first) document.getElementById(`membership-new-${first}`)?.focus()
      return
    }
    setErrors({})
    setSubmitError('')
    setSaving(true)
    const result = await createMembershipPlanBrowser(built.body)
    setSaving(false)
    if (!result.ok) {
      setSubmitError(
        result.status === 409
          ? 'Ya existe un plan con ese código. Elegí otro.'
          : result.message,
      )
      return
    }
    onCreated(result.data)
  }

  const isMonthly = form.billingPeriod === 'MONTH'

  return (
    <form
      className="mt-8 flex flex-col gap-4 border-t border-border pt-6"
      aria-labelledby="membership-create-heading"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <h3 id="membership-create-heading" className="text-lg font-semibold">
        Crear plan
      </h3>
      <p className="text-sm text-muted-foreground">
        El código y el período no se pueden cambiar después de crear el plan.
        La moneda es EUR.
      </p>
      {submitError ? <Alert>{submitError}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Código"
          htmlFor="membership-new-code"
          error={errors.code}
          hint="Identificador interno, ej. semestral."
        >
          <Input
            id="membership-new-code"
            value={form.code}
            maxLength={32}
            autoComplete="off"
            aria-invalid={errors.code ? true : undefined}
            onChange={(event) => patch({ code: event.target.value })}
          />
        </Field>
        <Field label="Nombre" htmlFor="membership-new-name" error={errors.name}>
          <Input
            id="membership-new-name"
            value={form.name}
            maxLength={80}
            aria-invalid={errors.name ? true : undefined}
            onChange={(event) => patch({ name: event.target.value })}
          />
        </Field>
        <Field
          label="Período de facturación"
          htmlFor="membership-new-billingPeriod"
          error={errors.billingPeriod}
        >
          <Select
            id="membership-new-billingPeriod"
            value={form.billingPeriod}
            onChange={(event) =>
              patch({
                billingPeriod: event.target.value as CreatePlanForm['billingPeriod'],
              })
            }
          >
            {MEMBERSHIP_BILLING_PERIODS.map((period) => (
              <option key={period} value={period}>
                {MEMBERSHIP_PERIOD_LABELS[period]}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Precio por período (EUR)"
          htmlFor="membership-new-price"
          error={errors.price}
          hint="Importe que se cobra en cada ciclo."
        >
          <Input
            id="membership-new-price"
            inputMode="decimal"
            value={form.price}
            aria-invalid={errors.price ? true : undefined}
            onChange={(event) => patch({ price: event.target.value })}
          />
        </Field>
        {!isMonthly ? (
          <>
            <Field
              label="Equivalente mensual"
              htmlFor="membership-new-monthlyEquivalent"
              error={errors.monthlyEquivalent}
              hint="Opcional. Se muestra como precio principal."
            >
              <Input
                id="membership-new-monthlyEquivalent"
                inputMode="decimal"
                value={form.monthlyEquivalent}
                aria-invalid={errors.monthlyEquivalent ? true : undefined}
                onChange={(event) => patch({ monthlyEquivalent: event.target.value })}
              />
            </Field>
            <Field
              label="Ahorro (%)"
              htmlFor="membership-new-savingsPercent"
              error={errors.savingsPercent}
              hint="Opcional. Solo texto informativo."
            >
              <Input
                id="membership-new-savingsPercent"
                inputMode="numeric"
                value={form.savingsPercent}
                aria-invalid={errors.savingsPercent ? true : undefined}
                onChange={(event) => patch({ savingsPercent: event.target.value })}
              />
            </Field>
          </>
        ) : null}
      </div>

      <Field
        label="Puntos destacados (uno por línea)"
        htmlFor="membership-new-highlights"
        error={errors.highlights}
        hint="Opcional."
      >
        <Textarea
          id="membership-new-highlights"
          rows={4}
          value={form.highlights}
          aria-invalid={errors.highlights ? true : undefined}
          onChange={(event) => patch({ highlights: event.target.value })}
        />
      </Field>

      <div className="flex items-start gap-2">
        <input
          id="membership-new-isRecommended"
          type="checkbox"
          className="mt-1 size-4 accent-primary"
          checked={form.isRecommended}
          onChange={(event) => patch({ isRecommended: event.target.checked })}
        />
        <label htmlFor="membership-new-isRecommended" className="text-sm">
          Plan recomendado («Mayor ahorro»)
          <span className="block text-xs text-muted-foreground">
            Solo un plan puede estar recomendado; marcar este quita la marca de los demás.
          </span>
        </label>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Cancelar
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? 'Creando…' : 'Crear plan'}
        </Button>
      </div>
    </form>
  )
}
