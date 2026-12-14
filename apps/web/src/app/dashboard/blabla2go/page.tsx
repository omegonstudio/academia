'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import type {
  Blabla2goOffer,
  UpdateBlabla2goOfferRequest,
} from '@academia/shared'
import { DashboardShell } from '@/components/dashboard-shell'
import { useSessionUser } from '@/components/session-provider'
import { Alert, Button, Field, Input, Textarea } from '@/components/ui/primitives'
import {
  getBlabla2goOfferBrowser,
  updateBlabla2goOfferBrowser,
} from '@/lib/api-browser'
import { minorToInput, parseAmountInputToMinor } from '@/lib/membership-catalog'

type FormState = {
  editionLabel: string
  title: string
  lead: string
  priceLabel: string
  price: string
  priceNote: string
  durationLabel: string
  firstSessionDate: string
  firstSessionTime: string
  timezoneLabel: string
  scheduleSummary: string
  enrollUrl: string
  enrollLabel: string
  sourceUrl: string
  tagline: string
  closing: string
  commercialNote: string
  audienceQuestions: string
  testimonials: string
  whatItIs: string
  howItWorks: string
  commitments: string
  ifYouMissLive: string
  aboutSara: string
  notAssumed: string
  pending: string
}

function linesToList(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

function listToLines(items: readonly string[]): string {
  return items.join('\n')
}

function toForm(offer: Blabla2goOffer): FormState {
  return {
    editionLabel: offer.editionLabel,
    title: offer.title,
    lead: offer.lead,
    priceLabel: offer.priceLabel,
    price: minorToInput(offer.priceAmountMinor),
    priceNote: offer.priceNote,
    durationLabel: offer.durationLabel,
    firstSessionDate: offer.firstSessionDate ?? '',
    firstSessionTime: offer.firstSessionTime ?? '',
    timezoneLabel: offer.timezoneLabel,
    scheduleSummary: offer.scheduleSummary,
    enrollUrl: offer.enrollUrl,
    enrollLabel: offer.enrollLabel,
    sourceUrl: offer.sourceUrl ?? '',
    tagline: offer.tagline,
    closing: offer.closing,
    commercialNote: offer.commercialNote,
    audienceQuestions: listToLines(offer.audienceQuestions),
    testimonials: listToLines(offer.testimonials),
    whatItIs: listToLines(offer.whatItIs),
    howItWorks: listToLines(offer.howItWorks),
    commitments: listToLines(offer.commitments),
    ifYouMissLive: listToLines(offer.ifYouMissLive),
    aboutSara: listToLines(offer.aboutSara),
    notAssumed: listToLines(offer.notAssumed),
    pending: listToLines(offer.pending),
  }
}

/**
 * Admin editor for the public Blabla2Go landing. One bullet per line in the
 * textareas; price/date/time are structured so future editions can be updated
 * without a deploy.
 */
export default function Blabla2GoAdminPage() {
  const user = useSessionUser()
  const canEdit = user.role === 'SUPER_ADMIN' || user.role === 'DIRECTOR'
  const canRead =
    canEdit || user.role === 'ADMINISTRATIVE'

  const [form, setForm] = useState<FormState | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const load = useCallback(async () => {
    const result = await getBlabla2goOfferBrowser()
    setLoading(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setForm(toForm(result.data))
    setError(null)
  }, [])

  useEffect(() => {
    if (!canRead) {
      setLoading(false)
      return
    }
    void load()
  }, [canRead, load])

  if (!canRead) {
    return (
      <DashboardShell title="Blabla2Go">
        <Alert tone="info">
          Solo dirección y administración pueden ver este contenido.
        </Alert>
      </DashboardShell>
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canEdit || !form || busy) return

    const amountMinor = parseAmountInputToMinor(form.price)
    if (!amountMinor) {
      setError('Ingresá un precio mayor a 0 (ej. 62,00).')
      return
    }

    const body: UpdateBlabla2goOfferRequest = {
      editionLabel: form.editionLabel.trim(),
      title: form.title.trim(),
      lead: form.lead.trim(),
      priceLabel: form.priceLabel.trim(),
      priceAmountMinor: amountMinor,
      priceNote: form.priceNote.trim(),
      durationLabel: form.durationLabel.trim(),
      firstSessionDate: form.firstSessionDate.trim() || null,
      firstSessionTime: form.firstSessionTime.trim() || null,
      timezoneLabel: form.timezoneLabel.trim(),
      scheduleSummary: form.scheduleSummary.trim(),
      enrollUrl: form.enrollUrl.trim(),
      enrollLabel: form.enrollLabel.trim(),
      sourceUrl: form.sourceUrl.trim() || null,
      tagline: form.tagline.trim(),
      closing: form.closing.trim(),
      commercialNote: form.commercialNote.trim(),
      audienceQuestions: linesToList(form.audienceQuestions),
      testimonials: linesToList(form.testimonials),
      whatItIs: linesToList(form.whatItIs),
      howItWorks: linesToList(form.howItWorks),
      commitments: linesToList(form.commitments),
      ifYouMissLive: linesToList(form.ifYouMissLive),
      aboutSara: linesToList(form.aboutSara),
      notAssumed: linesToList(form.notAssumed),
      pending: linesToList(form.pending),
    }

    setBusy(true)
    setError(null)
    setSuccess(null)
    const result = await updateBlabla2goOfferBrowser(body)
    setBusy(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setForm(toForm(result.data))
    setSuccess('Cambios guardados. La landing pública ya los usa.')
  }

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev))
  }

  return (
    <DashboardShell title="Blabla2Go">
      <p className="mb-6 max-w-3xl text-sm leading-6 text-muted-foreground">
        Editá precio, duración, fecha, horario y los textos de la landing
        pública <code className="text-foreground">/blabla2go</code>. En las
        listas, un ítem por línea: al guardar reemplazan el copy actual.
      </p>

      {!canEdit ? (
        <div className="mb-6">
          <Alert tone="info">
            Solo lectura: SUPER_ADMIN y DIRECTOR pueden guardar cambios.
          </Alert>
        </div>
      ) : null}

      {error ? (
        <div className="mb-6">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-muted-foreground" role="status">
          Cargando oferta…
        </p>
      ) : !form ? (
        <p className="text-sm text-muted-foreground" role="status">
          No hay oferta para mostrar.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="max-w-3xl space-y-8">
          {success ? (
            <Alert tone="success">
              <span role="status">{success}</span>
            </Alert>
          ) : null}

          <section aria-labelledby="b2g-edition" className="space-y-4">
            <h2 id="b2g-edition" className="text-lg font-semibold">
              Edición y precio
            </h2>
            <Field label="Etiqueta de edición" htmlFor="b2g-editionLabel">
              <Input
                id="b2g-editionLabel"
                value={form.editionLabel}
                onChange={(e) => setField('editionLabel', e.target.value)}
                disabled={!canEdit || busy}
                required
              />
            </Field>
            <Field label="Título" htmlFor="b2g-title">
              <Input
                id="b2g-title"
                value={form.title}
                onChange={(e) => setField('title', e.target.value)}
                disabled={!canEdit || busy}
                required
              />
            </Field>
            <Field label="Lead / introducción" htmlFor="b2g-lead">
              <Textarea
                id="b2g-lead"
                rows={4}
                value={form.lead}
                onChange={(e) => setField('lead', e.target.value)}
                disabled={!canEdit || busy}
                required
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Etiqueta del precio" htmlFor="b2g-priceLabel">
                <Input
                  id="b2g-priceLabel"
                  value={form.priceLabel}
                  onChange={(e) => setField('priceLabel', e.target.value)}
                  disabled={!canEdit || busy}
                  required
                />
              </Field>
              <Field label="Precio (EUR)" htmlFor="b2g-price">
                <Input
                  id="b2g-price"
                  inputMode="decimal"
                  value={form.price}
                  onChange={(e) => setField('price', e.target.value)}
                  disabled={!canEdit || busy}
                  required
                  placeholder="62,00"
                />
              </Field>
            </div>
            <Field label="Nota bajo el precio" htmlFor="b2g-priceNote">
              <Input
                id="b2g-priceNote"
                value={form.priceNote}
                onChange={(e) => setField('priceNote', e.target.value)}
                disabled={!canEdit || busy}
              />
            </Field>
            <Field label="Duración" htmlFor="b2g-duration">
              <Input
                id="b2g-duration"
                value={form.durationLabel}
                onChange={(e) => setField('durationLabel', e.target.value)}
                disabled={!canEdit || busy}
                required
                placeholder="3 meses"
              />
            </Field>
          </section>

          <section aria-labelledby="b2g-schedule" className="space-y-4">
            <h2 id="b2g-schedule" className="text-lg font-semibold">
              Fecha y horario
            </h2>
            <Field label="Resumen de calendario" htmlFor="b2g-scheduleSummary">
              <Input
                id="b2g-scheduleSummary"
                value={form.scheduleSummary}
                onChange={(e) => setField('scheduleSummary', e.target.value)}
                disabled={!canEdit || busy}
                required
                placeholder="Último miércoles de cada mes"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Primera sesión (fecha)" htmlFor="b2g-date">
                <Input
                  id="b2g-date"
                  type="date"
                  value={form.firstSessionDate}
                  onChange={(e) => setField('firstSessionDate', e.target.value)}
                  disabled={!canEdit || busy}
                />
              </Field>
              <Field label="Horario (HH:mm)" htmlFor="b2g-time">
                <Input
                  id="b2g-time"
                  type="time"
                  value={form.firstSessionTime}
                  onChange={(e) => setField('firstSessionTime', e.target.value)}
                  disabled={!canEdit || busy}
                />
              </Field>
              <Field label="Zona horaria (texto)" htmlFor="b2g-tz">
                <Input
                  id="b2g-tz"
                  value={form.timezoneLabel}
                  onChange={(e) => setField('timezoneLabel', e.target.value)}
                  disabled={!canEdit || busy}
                  required
                  placeholder="hora española"
                />
              </Field>
            </div>
          </section>

          <section aria-labelledby="b2g-cta" className="space-y-4">
            <h2 id="b2g-cta" className="text-lg font-semibold">
              Inscripción
            </h2>
            <Field label="URL de pago (https)" htmlFor="b2g-enrollUrl">
              <Input
                id="b2g-enrollUrl"
                type="url"
                value={form.enrollUrl}
                onChange={(e) => setField('enrollUrl', e.target.value)}
                disabled={!canEdit || busy}
                required
              />
            </Field>
            <Field label="Texto del botón" htmlFor="b2g-enrollLabel">
              <Input
                id="b2g-enrollLabel"
                value={form.enrollLabel}
                onChange={(e) => setField('enrollLabel', e.target.value)}
                disabled={!canEdit || busy}
                required
              />
            </Field>
            <Field label="URL fuente (opcional)" htmlFor="b2g-sourceUrl">
              <Input
                id="b2g-sourceUrl"
                type="url"
                value={form.sourceUrl}
                onChange={(e) => setField('sourceUrl', e.target.value)}
                disabled={!canEdit || busy}
              />
            </Field>
          </section>

          <section aria-labelledby="b2g-copy" className="space-y-4">
            <h2 id="b2g-copy" className="text-lg font-semibold">
              Textos (un ítem por línea)
            </h2>
            {(
              [
                ['audienceQuestions', 'Preguntas “¿es para vos?”'],
                ['testimonials', 'Testimonios'],
                ['whatItIs', 'Qué es'],
                ['howItWorks', 'Cómo funciona'],
                ['commitments', 'Compromisos'],
                ['ifYouMissLive', 'Si no podés al directo'],
                ['aboutSara', 'Quién hay detrás'],
                ['notAssumed', 'Qué no es'],
                ['pending', 'Pendientes (aviso interno)'],
              ] as const
            ).map(([key, label]) => (
              <Field key={key} label={label} htmlFor={`b2g-${key}`}>
                <Textarea
                  id={`b2g-${key}`}
                  rows={4}
                  value={form[key]}
                  onChange={(e) => setField(key, e.target.value)}
                  disabled={!canEdit || busy}
                />
              </Field>
            ))}
            <Field label="Tagline" htmlFor="b2g-tagline">
              <Textarea
                id="b2g-tagline"
                rows={2}
                value={form.tagline}
                onChange={(e) => setField('tagline', e.target.value)}
                disabled={!canEdit || busy}
                required
              />
            </Field>
            <Field label="Cierre" htmlFor="b2g-closing">
              <Textarea
                id="b2g-closing"
                rows={2}
                value={form.closing}
                onChange={(e) => setField('closing', e.target.value)}
                disabled={!canEdit || busy}
                required
              />
            </Field>
            <Field label="Nota comercial" htmlFor="b2g-commercialNote">
              <Textarea
                id="b2g-commercialNote"
                rows={3}
                value={form.commercialNote}
                onChange={(e) => setField('commercialNote', e.target.value)}
                disabled={!canEdit || busy}
                required
              />
            </Field>
          </section>

          {canEdit ? (
            <Button type="submit" disabled={busy}>
              {busy ? 'Guardando…' : 'Guardar cambios'}
            </Button>
          ) : null}
        </form>
      )}
    </DashboardShell>
  )
}
