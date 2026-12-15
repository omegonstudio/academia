'use client'

import { useCallback, useEffect, useState } from 'react'
import type {
  MembershipPlan,
  UpdateMembershipPlanRequest,
} from '@academia/shared'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { Alert, Badge, Button, Card, Field, Input, Textarea } from '@/components/ui/primitives'
import {
  listMembershipPlansBrowser,
  reorderMembershipPlansBrowser,
  setMembershipPlanActiveBrowser,
  updateMembershipPlanBrowser,
} from '@/lib/api-browser'
import {
  MEMBERSHIP_PERIOD_LABELS,
  minorToInput,
  parseAmountInputToMinor,
} from '@/lib/membership-catalog'
import { formatMembershipPrice } from '@/lib/membership-plans'
import { MembershipPlanCreateForm } from './membership-plan-create-form'
import { MembershipPlanHistory } from './membership-plan-history'

type MembershipAdminPanelProps = {
  /** SUPER_ADMIN / DIRECTOR edit; ADMINISTRATIVE gets a read-only view. */
  canEdit: boolean
  /** Called after any successful mutation so the student preview refreshes. */
  onChanged?: () => void
}

type FormState = {
  name: string
  price: string
  monthlyEquivalent: string
  savingsPercent: string
  highlights: string
  isRecommended: boolean
}

type FormErrors = Partial<Record<keyof FormState, string>>

function toForm(plan: MembershipPlan): FormState {
  return {
    name: plan.name,
    price: minorToInput(plan.amountMinor),
    monthlyEquivalent:
      plan.monthlyEquivalentMinor === null
        ? ''
        : minorToInput(plan.monthlyEquivalentMinor),
    savingsPercent:
      plan.savingsPercent === null ? '' : String(plan.savingsPercent),
    highlights: plan.highlights.join('\n'),
    isRecommended: plan.isRecommended,
  }
}

function money(minor: string, plan: MembershipPlan): string {
  return formatMembershipPrice(Number(minor) / 100, plan.currency)
}

/**
 * Builds the PATCH body and field errors. Money stays in minor units (exact
 * string math); the server re-validates everything.
 */
function buildUpdate(
  plan: MembershipPlan,
  form: FormState,
): { body: UpdateMembershipPlanRequest } | { errors: FormErrors } {
  const errors: FormErrors = {}
  const name = form.name.trim()
  if (name.length === 0 || name.length > 80) {
    errors.name = 'Ingresá un nombre de hasta 80 caracteres.'
  }

  const amountMinor = parseAmountInputToMinor(form.price)
  if (!amountMinor) {
    errors.price = 'Ingresá un precio mayor a 0 (ej. 31,00).'
  }

  const isMonthly = plan.billingPeriod === 'MONTH'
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
      const value = Number(form.savingsPercent)
      if (!/^\d{1,3}$/.test(form.savingsPercent.trim()) || value > 100) {
        errors.savingsPercent = 'Ingresá un entero entre 0 y 100.'
      } else {
        savingsPercent = value
      }
    }
  }

  const highlights = form.highlights
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
  if (highlights.length > 10 || highlights.some((line) => line.length > 160)) {
    errors.highlights = 'Hasta 10 líneas de 160 caracteres.'
  }

  if (Object.keys(errors).length > 0 || !amountMinor) return { errors }

  return {
    body: {
      name,
      amountMinor,
      ...(isMonthly ? {} : { monthlyEquivalentMinor, savingsPercent }),
      highlights,
      isRecommended: form.isRecommended,
    },
  }
}

export function MembershipAdminPanel({
  canEdit,
  onChanged,
}: MembershipAdminPanelProps) {
  const [plans, setPlans] = useState<MembershipPlan[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState | null>(null)
  const [errors, setErrors] = useState<FormErrors>({})
  const [saveError, setSaveError] = useState('')
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [historyPlanId, setHistoryPlanId] = useState<string | null>(null)
  const [historyVersion, setHistoryVersion] = useState(0)
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    const result = await listMembershipPlansBrowser()
    setLoading(false)
    if (!result.ok) {
      setLoadError(result.message)
      return
    }
    setPlans(result.data)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    // Move focus into the edit form so keyboard/screen-reader users land on it.
    if (editingId) document.getElementById('membership-name')?.focus()
  }, [editingId])

  const editing = plans.find((plan) => plan.id === editingId) ?? null
  const historyPlan = plans.find((plan) => plan.id === historyPlanId) ?? null

  function startCreate() {
    cancelEdit()
    setHistoryPlanId(null)
    setNotice('')
    setActionError('')
    setCreating(true)
  }

  async function handleCreated(created: MembershipPlan) {
    setCreating(false)
    setActionError('')
    // Refetch so ordering and the single-recommended invariant come from the server.
    const refreshed = await listMembershipPlansBrowser()
    if (refreshed.ok) {
      setPlans(refreshed.data)
    } else {
      setPlans((current) => [...current, created])
    }
    setNotice(`Plan «${created.name}» creado.`)
    onChanged?.()
    document.getElementById('membership-admin-heading')?.focus()
  }

  function startEdit(plan: MembershipPlan) {
    setCreating(false)
    setEditingId(plan.id)
    setHistoryPlanId(plan.id)
    setForm(toForm(plan))
    setErrors({})
    setSaveError('')
    setNotice('')
    setActionError('')
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(null)
    setErrors({})
    setSaveError('')
  }

  function patchForm(patch: Partial<FormState>) {
    setForm((current) => (current ? { ...current, ...patch } : current))
  }

  function replacePlan(updated: MembershipPlan) {
    setPlans((current) =>
      current.map((plan) => {
        if (plan.id === updated.id) return updated
        // Server keeps a single recommended plan.
        return updated.isRecommended && plan.isRecommended
          ? { ...plan, isRecommended: false }
          : plan
      }),
    )
  }

  async function save() {
    if (!editing || !form || saving) return
    const built = buildUpdate(editing, form)
    if ('errors' in built) {
      setErrors(built.errors)
      setSaveError('Revisá los campos marcados.')
      return
    }
    setErrors({})
    setSaveError('')
    setNotice('')
    setSaving(true)
    const result = await updateMembershipPlanBrowser(editing.id, built.body)
    setSaving(false)
    if (!result.ok) {
      setSaveError(result.message)
      return
    }
    replacePlan(result.data)
    setHistoryVersion((value) => value + 1)
    setNotice(`Plan «${result.data.name}» guardado.`)
    cancelEdit()
    onChanged?.()
  }

  async function toggleActive(plan: MembershipPlan) {
    if (busyId) return
    setBusyId(plan.id)
    setActionError('')
    setNotice('')
    const result = await setMembershipPlanActiveBrowser(plan.id, !plan.isActive)
    setBusyId(null)
    if (!result.ok) {
      setActionError(result.message)
      return
    }
    replacePlan(result.data)
    setNotice(
      result.data.isActive
        ? `Plan «${result.data.name}» activado.`
        : `Plan «${result.data.name}» desactivado: ya no se muestra a los alumnos.`,
    )
    onChanged?.()
  }

  async function move(plan: MembershipPlan, direction: -1 | 1) {
    if (busyId) return
    const index = plans.findIndex((item) => item.id === plan.id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= plans.length) return
    const ids = plans.map((item) => item.id)
    ;[ids[index], ids[target]] = [ids[target]!, ids[index]!]
    setBusyId(plan.id)
    setActionError('')
    setNotice('')
    const result = await reorderMembershipPlansBrowser(ids)
    setBusyId(null)
    if (!result.ok) {
      setActionError(result.message)
      return
    }
    setPlans(result.data)
    setNotice('Orden actualizado.')
    onChanged?.()
  }

  if (loading) {
    return (
      <Card className="mb-10 p-6">
        <p className="text-sm text-muted-foreground" role="status">
          Cargando planes de membresía…
        </p>
      </Card>
    )
  }

  if (loadError) {
    return (
      <Card className="mb-10 p-6">
        <Alert>{loadError}</Alert>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => void load()}
        >
          Reintentar
        </Button>
      </Card>
    )
  }

  return (
    <section aria-labelledby="membership-admin-heading" className="mb-10">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2
            id="membership-admin-heading"
            tabIndex={-1}
            className="text-xl font-semibold tracking-tight"
          >
            Administrar planes
          </h2>
          {canEdit && !creating ? (
            <Button
              type="button"
              size="sm"
              disabled={saving || busyId !== null}
              onClick={startCreate}
            >
              Crear plan
            </Button>
          ) : null}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {canEdit
            ? 'Los precios se guardan en el servidor. Los cambios no afectan suscripciones ni cobros ya creados.'
            : 'Vista de solo lectura. Solo Dirección puede modificar los planes.'}
        </p>

        <div aria-live="polite" className="mt-4 empty:hidden">
          {notice ? (
            <p className="text-sm font-medium text-primary" role="status">
              {notice}
            </p>
          ) : null}
        </div>
        {actionError ? (
          <div className="mt-3">
            <Alert>{actionError}</Alert>
          </div>
        ) : null}

        {plans.length === 0 ? (
          <p className="mt-6 text-sm text-muted-foreground">
            Todavía no hay planes configurados.
          </p>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <caption className="sr-only">
                Planes de membresía Nivel Plata
              </caption>
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th scope="col" className="py-2 pr-3 font-semibold">Plan</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Período</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Precio</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Equiv. mensual</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Ahorro</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Estado</th>
                  {canEdit ? (
                    <th scope="col" className="py-2 pl-3 font-semibold">Acciones</th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {plans.map((plan, index) => (
                  <tr key={plan.id} className="border-b border-border/60 align-top">
                    <th scope="row" className="py-3 pr-3 font-medium">
                      {plan.name}
                      <span className="block font-mono text-xs font-normal text-muted-foreground">
                        {plan.code}
                      </span>
                    </th>
                    <td className="px-3 py-3">{MEMBERSHIP_PERIOD_LABELS[plan.billingPeriod]}</td>
                    <td className="px-3 py-3">{money(plan.amountMinor, plan)}</td>
                    <td className="px-3 py-3">
                      {plan.monthlyEquivalentMinor === null
                        ? '—'
                        : money(plan.monthlyEquivalentMinor, plan)}
                    </td>
                    <td className="px-3 py-3">
                      {plan.savingsPercent === null ? '—' : `${plan.savingsPercent} %`}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone={plan.isActive ? 'success' : 'neutral'}>
                          {plan.isActive ? 'Activo' : 'Inactivo'}
                        </Badge>
                        {plan.isRecommended ? <Badge tone="info">Recomendado</Badge> : null}
                      </div>
                    </td>
                    {canEdit ? (
                      <td className="py-3 pl-3">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={saving || busyId !== null}
                            onClick={() => startEdit(plan)}
                            aria-label={`Editar plan ${plan.name}`}
                          >
                            Editar
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            aria-pressed={historyPlanId === plan.id}
                            onClick={() =>
                              setHistoryPlanId(
                                historyPlanId === plan.id ? null : plan.id,
                              )
                            }
                            aria-label={`${historyPlanId === plan.id ? 'Ocultar' : 'Ver'} historial de precios del plan ${plan.name}`}
                          >
                            Historial
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busyId !== null}
                            onClick={() => void toggleActive(plan)}
                            aria-label={`${plan.isActive ? 'Desactivar' : 'Activar'} plan ${plan.name}`}
                          >
                            {busyId === plan.id
                              ? 'Guardando…'
                              : plan.isActive
                                ? 'Desactivar'
                                : 'Activar'}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={busyId !== null || index === 0}
                            onClick={() => void move(plan, -1)}
                            aria-label={`Subir plan ${plan.name}`}
                          >
                            <ArrowUp className="size-4" aria-hidden />
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={busyId !== null || index === plans.length - 1}
                            onClick={() => void move(plan, 1)}
                            aria-label={`Bajar plan ${plan.name}`}
                          >
                            <ArrowDown className="size-4" aria-hidden />
                          </Button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {canEdit && historyPlan ? (
          <MembershipPlanHistory plan={historyPlan} version={historyVersion} />
        ) : null}

        {canEdit && creating ? (
          <MembershipPlanCreateForm
            onCreated={(plan) => void handleCreated(plan)}
            onCancel={() => setCreating(false)}
          />
        ) : null}

        {canEdit && editing && form ? (
          <form
            className="mt-8 flex flex-col gap-4 border-t border-border pt-6"
            aria-labelledby="membership-edit-heading"
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              void save()
            }}
          >
            <h3 id="membership-edit-heading" className="text-lg font-semibold">
              Editar plan {editing.name}
            </h3>
            {saveError ? <Alert>{saveError}</Alert> : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre" htmlFor="membership-name" error={errors.name}>
                <Input
                  id="membership-name"
                  value={form.name}
                  maxLength={80}
                  aria-invalid={errors.name ? true : undefined}
                  onChange={(event) => patchForm({ name: event.target.value })}
                />
              </Field>
              <Field
                label={`Precio por período (${editing.currency})`}
                htmlFor="membership-price"
                error={errors.price}
                hint="Importe que se cobra en cada ciclo."
              >
                <Input
                  id="membership-price"
                  inputMode="decimal"
                  value={form.price}
                  aria-invalid={errors.price ? true : undefined}
                  onChange={(event) => patchForm({ price: event.target.value })}
                />
              </Field>
              {editing.billingPeriod !== 'MONTH' ? (
                <>
                  <Field
                    label="Equivalente mensual"
                    htmlFor="membership-equivalent"
                    error={errors.monthlyEquivalent}
                    hint="Opcional. Se muestra como precio principal."
                  >
                    <Input
                      id="membership-equivalent"
                      inputMode="decimal"
                      value={form.monthlyEquivalent}
                      aria-invalid={errors.monthlyEquivalent ? true : undefined}
                      onChange={(event) =>
                        patchForm({ monthlyEquivalent: event.target.value })
                      }
                    />
                  </Field>
                  <Field
                    label="Ahorro (%)"
                    htmlFor="membership-savings"
                    error={errors.savingsPercent}
                    hint="Opcional. Solo texto informativo."
                  >
                    <Input
                      id="membership-savings"
                      inputMode="numeric"
                      value={form.savingsPercent}
                      aria-invalid={errors.savingsPercent ? true : undefined}
                      onChange={(event) =>
                        patchForm({ savingsPercent: event.target.value })
                      }
                    />
                  </Field>
                </>
              ) : null}
            </div>

            <Field
              label="Puntos destacados (uno por línea)"
              htmlFor="membership-highlights"
              error={errors.highlights}
            >
              <Textarea
                id="membership-highlights"
                rows={5}
                value={form.highlights}
                aria-invalid={errors.highlights ? true : undefined}
                onChange={(event) => patchForm({ highlights: event.target.value })}
              />
            </Field>

            <div className="flex items-start gap-2">
              <input
                id="membership-recommended"
                type="checkbox"
                className="mt-1 size-4 accent-primary"
                checked={form.isRecommended}
                disabled={!editing.isActive}
                onChange={(event) =>
                  patchForm({ isRecommended: event.target.checked })
                }
              />
              <label htmlFor="membership-recommended" className="text-sm">
                Plan recomendado («Mayor ahorro»)
                <span className="block text-xs text-muted-foreground">
                  {editing.isActive
                    ? 'Solo un plan puede estar recomendado; marcar este quita la marca de los demás.'
                    : 'Un plan inactivo no puede ser recomendado.'}
                </span>
              </label>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" onClick={cancelEdit} disabled={saving}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Guardando…' : 'Guardar plan'}
              </Button>
            </div>
          </form>
        ) : null}
      </Card>
    </section>
  )
}
