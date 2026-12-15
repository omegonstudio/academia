'use client'

import Link from 'next/link'
import { use, useCallback, useEffect, useState } from 'react'
import { notFound, useRouter } from 'next/navigation'
import { ArrowLeft, Edit3 } from 'lucide-react'
import type { Administrative, FinanceCurrency } from '@academia/shared'
import { FINANCE_CURRENCIES } from '@academia/shared'
import { DashboardShell, PageHeader } from '@/components/dashboard-shell'
import { useSessionUser } from '@/components/session-provider'
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Field,
  Input,
  Select,
  Skeleton,
} from '@/components/ui/primitives'
import {
  deactivateAdministrativeBrowser,
  getAdministrativeBrowser,
  purgeAdministrativeBrowser,
  updateAdministrativeBrowser,
} from '@/lib/api-browser'
import { formatMoneyMinor } from '@/lib/finance-display'
import { canEditCompensationUi } from '@/lib/stage1-identity'

function majorToMinorString(raw: string): string | null {
  const trimmed = raw.trim().replace(',', '.')
  if (!trimmed) return null
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null
  const [whole, frac = ''] = trimmed.split('.')
  return `${whole}${frac.padEnd(2, '0')}`.replace(/^0+(?=\d)/, '') || '0'
}

function minorToMajorInput(minor: string | null): string {
  if (!minor) return ''
  const padded = minor.padStart(3, '0')
  const whole = padded.slice(0, -2) || '0'
  const fraction = padded.slice(-2)
  return fraction === '00' ? whole : `${whole}.${fraction}`
}

export default function AdministrativeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const user = useSessionUser()
  const canEditCompensation = canEditCompensationUi(user.role)

  const [row, setRow] = useState<Administrative | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [confirmDeactivate, setConfirmDeactivate] = useState(false)
  const [confirmPurge, setConfirmPurge] = useState(false)
  const [saving, setSaving] = useState(false)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [salaryMajor, setSalaryMajor] = useState('')
  const [salaryCurrency, setSalaryCurrency] = useState<FinanceCurrency>('ARS')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const result = await getAdministrativeBrowser(id)
    setLoading(false)
    if (!result.ok) {
      if (result.status === 404) {
        setRow(null)
        return
      }
      setError(result.message)
      return
    }
    setRow(result.data)
    setFirstName(result.data.firstName)
    setLastName(result.data.lastName)
    setIsActive(result.data.isActive)
    setSalaryMajor(minorToMajorInput(result.data.salaryAmountMinor))
    setSalaryCurrency(result.data.salaryCurrency ?? 'ARS')
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  if (!loading && !row && !error) {
    notFound()
  }

  async function save() {
    if (!row || saving) return
    setSaving(true)
    setError('')

    let salaryAmountMinor: string | null | undefined
    if (canEditCompensation) {
      if (!salaryMajor.trim()) {
        salaryAmountMinor = null
      } else {
        const minor = majorToMinorString(salaryMajor)
        if (minor === null) {
          setSaving(false)
          setError('Salario inválido. Usá formato 150000 o 150000.50')
          return
        }
        salaryAmountMinor = minor
      }
    }

    const result = await updateAdministrativeBrowser(row.id, {
      firstName,
      lastName,
      isActive,
      ...(canEditCompensation
        ? {
            salaryAmountMinor: salaryAmountMinor ?? null,
            salaryCurrency:
              salaryAmountMinor === null || salaryAmountMinor === undefined
                ? null
                : salaryCurrency,
          }
        : {}),
    })
    setSaving(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setRow(result.data)
    setEditing(false)
  }

  async function confirmSoftDelete() {
    if (!row || saving) return
    setSaving(true)
    setError('')
    const result = await deactivateAdministrativeBrowser(row.id)
    setSaving(false)
    setConfirmDeactivate(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setRow(result.data)
    setIsActive(false)
  }

  async function reactivate() {
    if (!row || saving) return
    setSaving(true)
    setError('')
    const result = await updateAdministrativeBrowser(row.id, { isActive: true })
    setSaving(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setRow(result.data)
    setIsActive(true)
  }

  async function confirmHardDelete() {
    if (!row || saving) return
    setSaving(true)
    setError('')
    const result = await purgeAdministrativeBrowser(row.id)
    setSaving(false)
    setConfirmPurge(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    router.push('/dashboard/administratives')
  }

  return (
    <DashboardShell title="Detalle administrativo">
      <Link
        href="/dashboard/administratives"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Volver a administrativos
      </Link>

      {loading ? (
        <div className="grid gap-4">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : row ? (
        <>
          <PageHeader
            eyebrow="Ficha HR"
            title={`${row.firstName} ${row.lastName}`}
            description={row.email}
            action={
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={() => setEditing(!editing)}
                  disabled={saving}
                >
                  <Edit3 />
                  {editing ? 'Cancelar' : 'Editar'}
                </Button>
                {row.isActive ? (
                  <Button
                    variant="danger"
                    onClick={() => setConfirmDeactivate(true)}
                    disabled={saving}
                  >
                    Desactivar
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => void reactivate()}
                      disabled={saving}
                    >
                      {saving ? 'Reactivando…' : 'Reactivar'}
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => setConfirmPurge(true)}
                      disabled={saving}
                    >
                      Borrar perfil
                    </Button>
                  </>
                )}
              </div>
            }
          />
          {error ? (
            <div className="mb-5">
              <Alert tone="danger">{error}</Alert>
            </div>
          ) : null}
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="p-6">
              <h2 className="font-semibold">Identidad</h2>
              <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Nombre</dt>
                  <dd className="mt-1 font-medium">{row.firstName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Apellido</dt>
                  <dd className="mt-1 font-medium">{row.lastName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Email</dt>
                  <dd className="mt-1 font-medium">{row.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Estado</dt>
                  <dd className="mt-2">
                    <Badge tone={row.isActive ? 'success' : 'neutral'}>
                      {row.isActive ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </dd>
                </div>
              </dl>
            </Card>
            <Card className="p-6">
              <h2 className="font-semibold">Salario de referencia</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Dato de ficha HR. No genera liquidaciones ni pagos automáticos.
              </p>
              <p className="mt-5 text-lg font-semibold">
                {row.salaryAmountMinor && row.salaryCurrency
                  ? formatMoneyMinor(row.salaryAmountMinor, row.salaryCurrency)
                  : 'Sin salario configurado'}
              </p>
            </Card>
          </div>

          {editing ? (
            <Card className="mt-5 p-6">
              <h2 className="font-semibold">Editar ficha</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="Nombre" htmlFor="admin-edit-first">
                  <Input
                    id="admin-edit-first"
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                  />
                </Field>
                <Field label="Apellido" htmlFor="admin-edit-last">
                  <Input
                    id="admin-edit-last"
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                  />
                </Field>
                <Field label="Estado" htmlFor="admin-edit-active">
                  <Select
                    id="admin-edit-active"
                    value={isActive ? 'true' : 'false'}
                    onChange={(event) =>
                      setIsActive(event.target.value === 'true')
                    }
                  >
                    <option value="true">Activo</option>
                    <option value="false">Inactivo</option>
                  </Select>
                </Field>
                {canEditCompensation ? (
                  <>
                    <Field
                      label="Salario de referencia"
                      htmlFor="admin-edit-salary"
                      hint="Vacío = sin salario"
                    >
                      <Input
                        id="admin-edit-salary"
                        value={salaryMajor}
                        onChange={(event) => setSalaryMajor(event.target.value)}
                        placeholder="150000.00"
                        inputMode="decimal"
                      />
                    </Field>
                    <Field label="Moneda" htmlFor="admin-edit-currency">
                      <Select
                        id="admin-edit-currency"
                        value={salaryCurrency}
                        onChange={(event) =>
                          setSalaryCurrency(
                            event.target.value as FinanceCurrency,
                          )
                        }
                        disabled={!salaryMajor.trim()}
                      >
                        {FINANCE_CURRENCIES.map((currency) => (
                          <option key={currency} value={currency}>
                            {currency}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </>
                ) : null}
              </div>
              <Button
                className="mt-5"
                onClick={() => void save()}
                disabled={saving}
              >
                {saving ? 'Guardando…' : 'Guardar cambios'}
              </Button>
            </Card>
          ) : null}

          {confirmDeactivate ? (
            <ConfirmDialog
              title="¿Querés desactivar este administrativo?"
              description="No podrá iniciar sesión hasta que lo reactives."
              confirmLabel="Desactivar"
              onConfirm={() => {
                void confirmSoftDelete()
              }}
              onClose={() => setConfirmDeactivate(false)}
            />
          ) : null}

          {confirmPurge ? (
            <ConfirmDialog
              title="¿Estás seguro de borrar este perfil?"
              description="Esta acción elimina el perfil y el acceso de forma permanente. No se puede deshacer."
              confirmLabel="Borrar definitivamente"
              onConfirm={() => {
                void confirmHardDelete()
              }}
              onClose={() => setConfirmPurge(false)}
            />
          ) : null}
        </>
      ) : (
        <div>
          <Alert tone="danger">
            {error || 'No pudimos cargar el administrativo.'}
          </Alert>
          <Button className="mt-3" variant="outline" onClick={() => void load()}>
            Reintentar
          </Button>
        </div>
      )}
    </DashboardShell>
  )
}
