'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Eye, EyeOff, Plus, UserPlus } from 'lucide-react'
import type { Administrative, FinanceCurrency } from '@academia/shared'
import { FINANCE_CURRENCIES } from '@academia/shared'
import { DashboardShell, PageHeader } from '@/components/dashboard-shell'
import { useSessionUser } from '@/components/session-provider'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Select,
  Skeleton,
} from '@/components/ui/primitives'
import {
  listAdministrativesBrowser,
  provisionAdministrativeBrowser,
} from '@/lib/api-browser'
import { formatMoneyMinor } from '@/lib/finance-display'
import {
  canEditCompensationUi,
  canProvisionAdministrativeUi,
} from '@/lib/stage1-identity'

function majorToMinorString(raw: string): string | null {
  const trimmed = raw.trim().replace(',', '.')
  if (!trimmed) return null
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null
  const [whole, frac = ''] = trimmed.split('.')
  return `${whole}${frac.padEnd(2, '0')}`.replace(/^0+(?=\d)/, '') || '0'
}

export default function AdministrativesPage() {
  const user = useSessionUser()
  const canProvision = canProvisionAdministrativeUi(user.role)
  const canEditCompensation = canEditCompensationUi(user.role)

  const [rows, setRows] = useState<Administrative[]>([])
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [salaryMajor, setSalaryMajor] = useState('')
  const [salaryCurrency, setSalaryCurrency] = useState<FinanceCurrency>('ARS')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!canProvision) {
      setLoading(false)
      return
    }
    setLoading(true)
    setListError('')
    const result = await listAdministrativesBrowser()
    setLoading(false)
    if (!result.ok) {
      setListError(result.message)
      return
    }
    setRows(result.data)
  }, [canProvision])

  useEffect(() => {
    void load()
  }, [load])

  function openForm() {
    setSuccess('')
    setError('')
    setShowForm(true)
  }

  function closeForm() {
    if (submitting) return
    setShowForm(false)
    setFirstName('')
    setLastName('')
    setEmail('')
    setPassword('')
    setSalaryMajor('')
    setSalaryCurrency('ARS')
    setError('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    if (password.length < 12) {
      setError('La contraseña debe tener al menos 12 caracteres.')
      return
    }

    let salaryAmountMinor: string | null | undefined
    if (canEditCompensation && salaryMajor.trim()) {
      const minor = majorToMinorString(salaryMajor)
      if (minor === null) {
        setError('Salario inválido. Usá formato 150000 o 150000.50')
        return
      }
      salaryAmountMinor = minor
    } else if (canEditCompensation) {
      salaryAmountMinor = null
    }

    setError('')
    setSuccess('')
    setSubmitting(true)

    const result = await provisionAdministrativeBrowser({
      email: email.trim(),
      password,
      firstName: firstName.trim() || undefined,
      lastName: lastName.trim() || undefined,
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
    setSubmitting(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    setShowForm(false)
    setFirstName('')
    setLastName('')
    setEmail('')
    setPassword('')
    setSalaryMajor('')
    setSuccess(
      `Administrativo ${result.data.email} creado correctamente.`,
    )
    setRows((current) => [result.data, ...current])
  }

  if (!canProvision) {
    return (
      <DashboardShell title="Administrativos">
        <PageHeader
          eyebrow="Administración / Administrativos"
          title="Administrativos"
          description="Gestioná el acceso del equipo administrativo de la academia."
        />
        <Alert>
          Solo el director o el superadministrador pueden aprovisionar
          administrativos.
        </Alert>
      </DashboardShell>
    )
  }

  return (
    <DashboardShell title="Administrativos">
      <PageHeader
        eyebrow="Administración / Administrativos"
        title="Administrativos"
        description="Altas, ficha HR y salario de referencia (no liquida pagos automáticos)."
        action={
          <Button onClick={openForm} disabled={showForm}>
            <Plus className="size-4" />
            Nuevo administrativo
          </Button>
        }
      />

      {success ? (
        <div className="mb-6">
          <Alert tone="success">{success}</Alert>
        </div>
      ) : null}
      {listError ? (
        <div className="mb-6">
          <Alert>{listError}</Alert>
        </div>
      ) : null}

      {showForm ? (
        <Card className="mb-6 max-w-2xl p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
              <UserPlus className="size-5" />
            </span>
            <div>
              <h3 className="text-lg font-semibold">Nuevo administrativo</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Creá la cuenta y, si corresponde, un salario de referencia. Los
                permisos se configuran en Permisos.
              </p>
            </div>
          </div>
          <form
            onSubmit={(event) => void submit(event)}
            className="mt-8 flex flex-col gap-5"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre" htmlFor="admin-first">
                <Input
                  id="admin-first"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  disabled={submitting}
                  maxLength={80}
                />
              </Field>
              <Field label="Apellido" htmlFor="admin-last">
                <Input
                  id="admin-last"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  disabled={submitting}
                  maxLength={80}
                />
              </Field>
            </div>
            <Field label="Email" htmlFor="admin-email">
              <Input
                id="admin-email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nombre@academia.com"
                disabled={submitting}
                autoComplete="off"
              />
            </Field>
            <Field
              label="Contraseña"
              htmlFor="admin-password"
              hint="Al menos 12 caracteres"
            >
              <div className="relative">
                <Input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setError('')
                  }}
                  placeholder="Ingresá una contraseña segura"
                  className="pr-12"
                  disabled={submitting}
                  autoComplete="new-password"
                  minLength={12}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  aria-label={
                    showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </Field>
            {canEditCompensation ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Salario de referencia"
                  htmlFor="admin-salary"
                  hint="Opcional. No liquida pagos automáticos."
                >
                  <Input
                    id="admin-salary"
                    value={salaryMajor}
                    onChange={(event) => setSalaryMajor(event.target.value)}
                    placeholder="150000.00"
                    disabled={submitting}
                    inputMode="decimal"
                  />
                </Field>
                <Field label="Moneda" htmlFor="admin-currency">
                  <Select
                    id="admin-currency"
                    value={salaryCurrency}
                    onChange={(event) =>
                      setSalaryCurrency(event.target.value as FinanceCurrency)
                    }
                    disabled={submitting || !salaryMajor.trim()}
                  >
                    {FINANCE_CURRENCIES.map((currency) => (
                      <option key={currency} value={currency}>
                        {currency}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            ) : null}
            {error ? <Alert>{error}</Alert> : null}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={closeForm}
                disabled={submitting}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Creando…' : 'Crear administrativo'}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {loading ? (
        <div className="grid gap-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="Sin administrativos"
          description="Creá el primer acceso administrativo para el equipo."
          action={
            <Button onClick={openForm}>
              <UserPlus className="size-4" />
              Crear administrativo
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border">
            {rows.map((row) => (
              <li key={row.id}>
                <Link
                  href={`/dashboard/administratives/${row.id}`}
                  className="flex items-center justify-between gap-4 px-4 py-4 hover:bg-muted/40"
                >
                  <div>
                    <p className="font-medium">
                      {row.firstName} {row.lastName}
                    </p>
                    <p className="text-sm text-muted-foreground">{row.email}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {row.salaryAmountMinor && row.salaryCurrency
                        ? formatMoneyMinor(
                            row.salaryAmountMinor,
                            row.salaryCurrency,
                          )
                        : 'Sin salario de referencia'}
                    </p>
                  </div>
                  <Badge tone={row.isActive ? 'success' : 'neutral'}>
                    {row.isActive ? 'Activo' : 'Inactivo'}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </DashboardShell>
  )
}
