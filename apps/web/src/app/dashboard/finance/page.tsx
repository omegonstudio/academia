'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ACADEMY_PERCENTAGES,
  FINANCE_CURRENCIES,
  type AcademyPercentage,
  type Charge,
  type FinanceCurrency,
  type FinanceSettings,
  type Payment,
  type RevenueAllocation,
  type Teacher,
  type TeacherSettlement,
} from '@academia/shared'
import { DashboardShell, PageHeader } from '@/components/dashboard-shell'
import { useSessionUser } from '@/components/session-provider'
import { Alert, Button, Field, Input, Select, Skeleton } from '@/components/ui/primitives'
import {
  cancelChargeBrowser,
  createPaymentBrowser,
  createSettlementBrowser,
  getFinanceSettingsBrowser,
  listAllocationsBrowser,
  listChargesBrowser,
  listPaymentsBrowser,
  listSettlementsBrowser,
  listTeachersBrowser,
  markSettlementPaidBrowser,
  personFullName,
  refundPaymentBrowser,
  succeedManualPaymentBrowser,
  updateFinanceSettingsBrowser,
} from '@/lib/api-browser'
import {
  allocationKindLabel,
  chargeRevenueSource,
  chargeRevenueSourceLabel,
  formatChargeRow,
  formatMoneyMinor,
  paymentProviderLabel,
  paymentStatusLabel,
  settlementStatusLabel,
  shortId,
  type ChargeRevenueSource,
} from '@/lib/finance-display'
import {
  canEditFinanceSettingsUi,
  canMutateFinanceUi,
} from '@/lib/stage1-identity'

type FinanceTab = 'all' | ChargeRevenueSource

export default function FinancePage() {
  const user = useSessionUser()
  const canEditSettings = canEditFinanceSettingsUi(user.role)
  const canMutate = canMutateFinanceUi(user.role)

  const [settings, setSettings] = useState<FinanceSettings | null>(null)
  const [draftPct, setDraftPct] = useState<AcademyPercentage>(40)
  const [draftNoticeHours, setDraftNoticeHours] = useState(48)
  const [charges, setCharges] = useState<Charge[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [allocations, setAllocations] = useState<RevenueAllocation[]>([])
  const [settlements, setSettlements] = useState<TeacherSettlement[]>([])
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [loading, setLoading] = useState(true)
  const [savingSettings, setSavingSettings] = useState(false)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [chargeTab, setChargeTab] = useState<FinanceTab>('all')
  const [settlementForm, setSettlementForm] = useState({
    teacherId: '',
    periodStart: '',
    periodEnd: '',
    currency: 'ARS' as FinanceCurrency,
    note: '',
  })

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const [s, c, p, a, t, teachersRes] = await Promise.all([
      getFinanceSettingsBrowser(),
      listChargesBrowser(),
      listPaymentsBrowser(),
      listAllocationsBrowser(),
      listSettlementsBrowser(),
      listTeachersBrowser(),
    ])
    if (!s.ok) {
      setError(s.message)
      setLoading(false)
      return
    }
    if (!c.ok || !p.ok || !a.ok || !t.ok) {
      setError(
        (!c.ok && c.message) ||
          (!p.ok && p.message) ||
          (!a.ok && a.message) ||
          (!t.ok && t.message) ||
          'No pudimos cargar finanzas.',
      )
      setLoading(false)
      return
    }
    setSettings(s.data)
    setDraftPct(s.data.academyPercentage)
    setDraftNoticeHours(s.data.classCancellationNoticeHours)
    setCharges(c.data)
    setPayments(p.data)
    setAllocations(a.data)
    setSettlements(t.data)
    if (teachersRes.ok) {
      setTeachers(teachersRes.data.filter((row) => row.isActive))
    }
    setLoading(false)
  }, [])

  const filteredCharges = useMemo(() => {
    if (chargeTab === 'all') return charges
    return charges.filter((charge) => chargeRevenueSource(charge) === chargeTab)
  }, [charges, chargeTab])

  const chargeTabCounts = useMemo(() => {
    const counts: Record<FinanceTab, number> = {
      all: charges.length,
      membership: 0,
      class: 0,
      enrollment: 0,
      other: 0,
    }
    for (const charge of charges) {
      counts[chargeRevenueSource(charge)] += 1
    }
    return counts
  }, [charges])

  useEffect(() => {
    void load()
  }, [load])

  async function saveSettings() {
    if (!canEditSettings) return
    setSavingSettings(true)
    setError('')
    setSuccess('')
    const result = await updateFinanceSettingsBrowser({
      academyPercentage: draftPct,
      classCancellationNoticeHours: draftNoticeHours,
    })
    setSavingSettings(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSettings(result.data)
    setDraftNoticeHours(result.data.classCancellationNoticeHours)
    setSuccess(
      `Configuración guardada: academia ${result.data.academyPercentage}% / profesor ${result.data.teacherPercentage}%; aviso cancelación ${result.data.classCancellationNoticeHours} h.`,
    )
  }

  async function createManualPayment(chargeId: string) {
    setBusyId(chargeId)
    setError('')
    setSuccess('')
    const result = await createPaymentBrowser({
      chargeId,
      provider: 'MANUAL',
      idempotencyKey: `ui-manual-${chargeId}-${Date.now()}`,
    })
    setBusyId('')
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSuccess('Pago manual creado (pendiente).')
    await load()
  }

  async function cancelOpenCharge(chargeId: string) {
    if (!canMutate) return
    const confirmed = window.confirm(
      '¿Anular este cargo abierto? El alumno dejará de adeudarlo.',
    )
    if (!confirmed) return
    setBusyId(`cancel-${chargeId}`)
    setError('')
    setSuccess('')
    const result = await cancelChargeBrowser(chargeId)
    setBusyId('')
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSuccess('Cargo anulado.')
    await load()
  }

  async function succeedPayment(paymentId: string) {
    setBusyId(paymentId)
    setError('')
    setSuccess('')
    const result = await succeedManualPaymentBrowser(paymentId)
    setBusyId('')
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSuccess('Pago confirmado. Allocation congelada.')
    await load()
  }

  async function refundPayment(paymentId: string) {
    setBusyId(paymentId)
    setError('')
    setSuccess('')
    const result = await refundPaymentBrowser(paymentId, 'Reembolso total desde panel')
    setBusyId('')
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSuccess('Reembolso total registrado.')
    await load()
  }

  async function markPaid(settlementId: string) {
    setBusyId(settlementId)
    setError('')
    setSuccess('')
    const result = await markSettlementPaidBrowser(settlementId)
    setBusyId('')
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSuccess('Liquidación marcada como pagada.')
    await load()
  }

  async function createSettlement() {
    if (!canMutate || !settlementForm.teacherId) return
    if (!settlementForm.periodStart || !settlementForm.periodEnd) {
      setError('Indicá el período de la liquidación.')
      return
    }
    setBusyId('settlement-create')
    setError('')
    setSuccess('')
    const periodStart = new Date(settlementForm.periodStart).toISOString()
    const periodEnd = new Date(
      `${settlementForm.periodEnd}T23:59:59.999`,
    ).toISOString()
    const result = await createSettlementBrowser({
      teacherId: settlementForm.teacherId,
      periodStart,
      periodEnd,
      currency: settlementForm.currency,
      ...(settlementForm.note.trim()
        ? { note: settlementForm.note.trim() }
        : {}),
    })
    setBusyId('')
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSuccess('Liquidación creada.')
    setSettlementForm((current) => ({ ...current, note: '' }))
    await load()
  }

  return (
    <DashboardShell title="Finanzas">
      <PageHeader
        title="Finanzas"
        description="Membresías, clases 1:1 / privadas, split, pagos y liquidaciones docentes."
      />
      <p className="mb-4 text-sm">
        <Link href="/dashboard/finance/submissions" className="underline">
          Bandeja de comprobantes
        </Link>
        {' · '}
        <Link href="/dashboard/membership" className="underline">
          Planes de membresía
        </Link>
      </p>

      {error ? <Alert tone="danger">{error}</Alert> : null}
      {success ? <Alert tone="success">{success}</Alert> : null}

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <div className="space-y-8">
          <section className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="text-lg font-semibold">Configuración financiera</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Solo SUPER_ADMIN y DIRECTOR pueden cambiar estos valores. Los
              allocations ya congelados no se recalculan.
            </p>
            {settings ? (
              <div className="mt-4 flex flex-wrap items-end gap-4">
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-muted-foreground">Academia %</span>
                  <select
                    className="min-h-10 rounded-xl border border-border bg-background px-3"
                    value={draftPct}
                    disabled={!canEditSettings || savingSettings}
                    onChange={(event) =>
                      setDraftPct(Number(event.target.value) as AcademyPercentage)
                    }
                  >
                    {ACADEMY_PERCENTAGES.map((value) => (
                      <option key={value} value={value}>
                        {value}%
                      </option>
                    ))}
                  </select>
                </label>
                <p className="text-sm">
                  Profesor:{' '}
                  <strong>{100 - draftPct}%</strong>
                </p>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-muted-foreground">
                    Aviso cancelación (horas)
                  </span>
                  <Input
                    type="number"
                    min={1}
                    max={720}
                    className="w-28"
                    value={draftNoticeHours}
                    disabled={!canEditSettings || savingSettings}
                    onChange={(event) =>
                      setDraftNoticeHours(Number(event.target.value) || 1)
                    }
                    aria-describedby="cancel-notice-help"
                  />
                </label>
                <p
                  id="cancel-notice-help"
                  className="max-w-xs text-xs text-muted-foreground"
                >
                  Con al menos este aviso antes del inicio, cancelar la clase no
                  cobra. Con menos aviso, el cargo OPEN se mantiene.
                </p>
                {canEditSettings ? (
                  <Button
                    type="button"
                    disabled={
                      savingSettings ||
                      (draftPct === settings.academyPercentage &&
                        draftNoticeHours ===
                          settings.classCancellationNoticeHours)
                    }
                    onClick={() => void saveSettings()}
                  >
                    {savingSettings ? 'Guardando…' : 'Guardar'}
                  </Button>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Solo lectura para tu rol.
                  </p>
                )}
              </div>
            ) : null}
          </section>

          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Cargos</h2>
              <div
                className="flex flex-wrap gap-2"
                role="tablist"
                aria-label="Filtrar cargos por origen"
              >
                {(
                  [
                    ['all', 'Todos'],
                    ['membership', 'Membresía'],
                    ['class', 'Clases / 1:1'],
                    ['enrollment', 'Matrícula'],
                    ['other', 'Otros'],
                  ] as const
                ).map(([value, label]) => (
                  <Button
                    key={value}
                    type="button"
                    size="sm"
                    variant={chargeTab === value ? 'primary' : 'outline'}
                    aria-pressed={chargeTab === value}
                    onClick={() => setChargeTab(value)}
                  >
                    {label} ({chargeTabCounts[value]})
                  </Button>
                ))}
              </div>
            </div>
            <FinanceTable
              title=""
              empty="No hay cargos en este filtro."
              headers={[
                'Estudiante',
                'Origen',
                'Monto',
                'Estado',
                'Contexto',
                'Creado',
                'Acciones',
              ]}
              rowCount={filteredCharges.length}
              hideTitle
            >
              {filteredCharges.map((charge) => {
                const display = formatChargeRow(charge)
                return (
                  <tr key={charge.id} className="border-t border-border">
                    <td className="px-3 py-2">
                      <Link
                        href={`/dashboard/finance/students/${charge.studentId}`}
                        className="text-primary underline-offset-2 hover:underline"
                      >
                        {charge.studentName?.trim() ||
                          shortId(charge.studentId)}
                      </Link>
                    </td>
                    <td className="px-3 py-2 text-xs">
                      {chargeRevenueSourceLabel(display.source)}
                    </td>
                    <td className="px-3 py-2">{display.amount}</td>
                    <td className="px-3 py-2">{display.status}</td>
                    <td className="px-3 py-2 text-xs text-muted-foreground">
                      {display.context}
                    </td>
                    <td className="px-3 py-2 text-xs">
                      {new Date(charge.createdAt).toLocaleString('es-AR')}
                    </td>
                    <td className="px-3 py-2">
                      {canMutate && charge.status === 'OPEN' ? (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={
                              busyId === charge.id ||
                              busyId === `cancel-${charge.id}`
                            }
                            onClick={() => void createManualPayment(charge.id)}
                          >
                            Pago manual
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={
                              busyId === charge.id ||
                              busyId === `cancel-${charge.id}`
                            }
                            onClick={() => void cancelOpenCharge(charge.id)}
                          >
                            Anular
                          </Button>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                )
              })}
            </FinanceTable>
          </section>

          <FinanceTable
            title="Pagos"
            empty="No hay pagos todavía."
            headers={[
              'Cargo',
              'Monto',
              'Proveedor',
              'Estado',
              'Ref.',
              'Acciones',
            ]}
            rowCount={payments.length}
          >
            {payments.map((payment) => (
              <tr key={payment.id} className="border-t border-border">
                <td className="px-3 py-2 font-mono text-xs">
                  {shortId(payment.chargeId)}
                </td>
                <td className="px-3 py-2">
                  {formatMoneyMinor(payment.amountMinor, payment.currency)}
                </td>
                <td className="px-3 py-2">
                  {paymentProviderLabel(payment.provider)}
                </td>
                <td className="px-3 py-2">
                  {paymentStatusLabel(payment.status)}
                </td>
                <td className="px-3 py-2 font-mono text-xs">
                  {payment.providerPaymentId
                    ? shortId(payment.providerPaymentId)
                    : '—'}
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-2">
                    {canMutate &&
                    payment.provider === 'MANUAL' &&
                    payment.status === 'PENDING' ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === payment.id}
                        onClick={() => void succeedPayment(payment.id)}
                      >
                        Confirmar
                      </Button>
                    ) : null}
                    {canMutate && payment.status === 'SUCCEEDED' ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        disabled={busyId === payment.id}
                        onClick={() => void refundPayment(payment.id)}
                      >
                        Reembolso total
                      </Button>
                    ) : null}
                    {!canMutate ||
                    (payment.status !== 'PENDING' &&
                      payment.status !== 'SUCCEEDED')
                      ? '—'
                      : null}
                  </div>
                </td>
              </tr>
            ))}
          </FinanceTable>

          <FinanceTable
            title="Asignaciones de ingresos (congeladas)"
            empty="No hay allocations todavía."
            headers={[
              'Tipo',
              'Profesor',
              'Academia %',
              'Academia',
              'Profesor $',
              'Fecha',
            ]}
            rowCount={allocations.length}
          >
            {allocations.map((row) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-3 py-2">{allocationKindLabel(row.kind)}</td>
                <td className="px-3 py-2">
                  <Link
                    href={`/dashboard/finance/teachers/${row.teacherId}`}
                    className="text-primary underline-offset-2 hover:underline"
                  >
                    {shortId(row.teacherId)}
                  </Link>
                </td>
                <td className="px-3 py-2">{row.academyPercentage}%</td>
                <td className="px-3 py-2">
                  {formatMoneyMinor(row.academyAmountMinor, row.currency)}
                </td>
                <td className="px-3 py-2">
                  {formatMoneyMinor(row.teacherAmountMinor, row.currency)}
                </td>
                <td className="px-3 py-2 text-xs">
                  {new Date(row.createdAt).toLocaleString('es-AR')}
                </td>
              </tr>
            ))}
          </FinanceTable>

          {canMutate ? (
            <section className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="text-lg font-semibold">Nueva liquidación</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Agrupa allocations del período para un docente (pago fuera de
                plataforma).
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Profesor" htmlFor="stl-teacher">
                  <Select
                    id="stl-teacher"
                    value={settlementForm.teacherId}
                    onChange={(event) =>
                      setSettlementForm((current) => ({
                        ...current,
                        teacherId: event.target.value,
                      }))
                    }
                  >
                    <option value="">Elegí docente</option>
                    {teachers.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {personFullName(teacher)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Desde" htmlFor="stl-start">
                  <Input
                    id="stl-start"
                    type="date"
                    value={settlementForm.periodStart}
                    onChange={(event) =>
                      setSettlementForm((current) => ({
                        ...current,
                        periodStart: event.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Hasta" htmlFor="stl-end">
                  <Input
                    id="stl-end"
                    type="date"
                    value={settlementForm.periodEnd}
                    onChange={(event) =>
                      setSettlementForm((current) => ({
                        ...current,
                        periodEnd: event.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Moneda" htmlFor="stl-currency">
                  <Select
                    id="stl-currency"
                    value={settlementForm.currency}
                    onChange={(event) =>
                      setSettlementForm((current) => ({
                        ...current,
                        currency: event.target.value as FinanceCurrency,
                      }))
                    }
                  >
                    {FINANCE_CURRENCIES.map((currency) => (
                      <option key={currency} value={currency}>
                        {currency}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <Field label="Nota (opcional)" htmlFor="stl-note">
                  <Input
                    id="stl-note"
                    value={settlementForm.note}
                    onChange={(event) =>
                      setSettlementForm((current) => ({
                        ...current,
                        note: event.target.value,
                      }))
                    }
                  />
                </Field>
                <Button
                  type="button"
                  disabled={
                    busyId === 'settlement-create' || !settlementForm.teacherId
                  }
                  onClick={() => void createSettlement()}
                >
                  {busyId === 'settlement-create'
                    ? 'Creando…'
                    : 'Crear liquidación'}
                </Button>
              </div>
            </section>
          ) : null}

          <FinanceTable
            title="Liquidaciones docentes"
            empty="No hay liquidaciones todavía."
            headers={['Profesor', 'Período', 'Monto', 'Estado', 'Acciones']}
            rowCount={settlements.length}
          >
            {settlements.map((row) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-3 py-2">
                  <Link
                    href={`/dashboard/finance/teachers/${row.teacherId}`}
                    className="text-primary underline-offset-2 hover:underline"
                  >
                    {shortId(row.teacherId)}
                  </Link>
                </td>
                <td className="px-3 py-2 text-xs">
                  {new Date(row.periodStart).toLocaleDateString('es-AR')} →{' '}
                  {new Date(row.periodEnd).toLocaleDateString('es-AR')}
                </td>
                <td className="px-3 py-2">
                  {formatMoneyMinor(row.totalTeacherAmountMinor, row.currency)}
                </td>
                <td className="px-3 py-2">
                  {settlementStatusLabel(row.status)}
                </td>
                <td className="px-3 py-2">
                  {canMutate && row.status === 'OPEN' ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={busyId === row.id}
                      onClick={() => void markPaid(row.id)}
                    >
                      Marcar pagado
                    </Button>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))}
          </FinanceTable>
        </div>
      )}
    </DashboardShell>
  )
}

function FinanceTable({
  title,
  empty,
  headers,
  rowCount,
  children,
  hideTitle = false,
}: {
  title: string
  empty: string
  headers: string[]
  rowCount: number
  children: React.ReactNode
  hideTitle?: boolean
}) {
  return (
    <section>
      {!hideTitle && title ? (
        <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      ) : null}
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              {headers.map((header) => (
                <th key={header} className="px-3 py-2 font-medium">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rowCount > 0 ? (
              children
            ) : (
              <tr>
                <td
                  colSpan={headers.length}
                  className="px-3 py-6 text-muted-foreground"
                >
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
