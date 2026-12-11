'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Globe2, Loader2 } from 'lucide-react'
import {
  DEFAULT_ACADEMY_TIMEZONE,
  isIanaTimeZone,
} from '@academia/shared'
import { updateTimezoneBrowser } from '@/lib/api-browser'
import { useAcademyTimezone, useSessionUser } from '@/components/session-provider'
import { Alert, Button, Select } from '@/components/ui/primitives'

function detectBrowserTimeZone(): string | null {
  try {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone
    return isIanaTimeZone(detected) ? detected : null
  } catch {
    return null
  }
}

function listTimeZones(): string[] {
  try {
    if (typeof Intl !== 'undefined' && 'supportedValuesOf' in Intl) {
      return (Intl as typeof Intl & { supportedValuesOf(key: string): string[] })
        .supportedValuesOf('timeZone')
        .filter(isIanaTimeZone)
    }
  } catch {
    // fall through
  }
  return [
    DEFAULT_ACADEMY_TIMEZONE,
    'UTC',
    'America/Mexico_City',
    'America/Bogota',
    'America/Lima',
    'America/Santiago',
    'America/Sao_Paulo',
    'Europe/Madrid',
    'Europe/London',
  ]
}

export function TimezonePreferenceForm() {
  const user = useSessionUser()
  const academyTimezone = useAcademyTimezone()
  const browserTz = useMemo(() => detectBrowserTimeZone(), [])
  const zones = useMemo(() => listTimeZones(), [])

  const [draft, setDraft] = useState<string>(
    user.timezone ?? browserTz ?? academyTimezone,
  )
  const [useAcademy, setUseAcademy] = useState(user.timezone === null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [savedTimezone, setSavedTimezone] = useState(user.timezone)

  useEffect(() => {
    if (
      !useAcademy &&
      browserTz &&
      savedTimezone === null &&
      draft === academyTimezone
    ) {
      setDraft(browserTz)
    }
  }, [academyTimezone, browserTz, draft, savedTimezone, useAcademy])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    setError('')
    setSuccess('')

    const next = useAcademy ? null : draft
    if (!useAcademy && !isIanaTimeZone(next)) {
      setError('Elegí una zona horaria IANA válida.')
      return
    }

    setLoading(true)
    try {
      const result = await updateTimezoneBrowser({ timezone: next })
      if (!result.ok) {
        setError(result.message)
        return
      }
      setSavedTimezone(result.data.user.timezone)
      setUseAcademy(result.data.user.timezone === null)
      if (result.data.user.timezone) {
        setDraft(result.data.user.timezone)
      }
      setSuccess('Zona horaria guardada.')
    } catch {
      setError('No pudimos conectarnos. Revisá tu conexión e intentá de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  const effective = savedTimezone ?? academyTimezone

  return (
    <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
          <Globe2 className="size-4" aria-hidden="true" />
        </span>
        <div>
          <h3 className="font-semibold">Zona horaria</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Usamos tu preferencia para mostrar horarios. Si no elegís una,
            aplica la de la academia ({academyTimezone}).
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <fieldset className="space-y-3">
          <legend className="sr-only">Preferencia de zona horaria</legend>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="radio"
              name="tz-mode"
              className="mt-1 size-4 accent-primary"
              checked={useAcademy}
              onChange={() => setUseAcademy(true)}
            />
            <span>
              Usar zona de la academia
              <span className="mt-0.5 block text-muted-foreground">
                {academyTimezone}
              </span>
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="radio"
              name="tz-mode"
              className="mt-1 size-4 accent-primary"
              checked={!useAcademy}
              onChange={() => setUseAcademy(false)}
            />
            <span>Usar una zona personalizada</span>
          </label>
        </fieldset>

        {!useAcademy ? (
          <div>
            <label htmlFor="timezone" className="text-sm font-medium">
              Zona IANA
            </label>
            <Select
              id="timezone"
              name="timezone"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              className="mt-2"
              required
              disabled={loading}
            >
              {browserTz && !zones.includes(browserTz) ? (
                <option value={browserTz}>{browserTz} (detectada)</option>
              ) : null}
              {zones.map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                  {zone === browserTz ? ' (detectada)' : ''}
                </option>
              ))}
            </Select>
            {browserTz ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Detectamos {browserTz} en este navegador.
              </p>
            ) : null}
          </div>
        ) : null}

        <p className="text-sm text-muted-foreground">
          Vigente ahora: <span className="font-medium text-foreground">{effective}</span>
        </p>

        {error ? <Alert tone="danger">{error}</Alert> : null}
        {success ? <Alert tone="success">{success}</Alert> : null}

        <Button type="submit" disabled={loading} className="w-full sm:w-auto">
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Guardando…
            </>
          ) : (
            'Guardar zona horaria'
          )}
        </Button>
      </form>
    </section>
  )
}
