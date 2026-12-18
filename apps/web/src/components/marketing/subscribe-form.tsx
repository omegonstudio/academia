'use client'

import { useState, type FormEvent } from 'react'
import { Alert, Button, Field, Input } from '@/components/ui/primitives'
import { subscribeMarketingPublicBrowser } from '@/lib/api-browser-marketing'

type Props = {
  /** Pre-selected marketing tag (e.g. pill slug). */
  tagSlug?: string
  heading?: string
  lead?: string
  submitLabel?: string
  idPrefix?: string
}

/**
 * Public lead capture (replaces external Mailchimp CTAs).
 * Consent checkbox required; honeypot field stays visually hidden.
 */
export function MarketingSubscribeForm({
  tagSlug,
  heading = 'Unite a la comunidad',
  lead = 'Dejanos tu correo para recibir el recurso y contenido gratuito.',
  submitLabel = 'Quiero el recurso',
  idPrefix = 'mkt-sub',
}: Props) {
  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [consent, setConsent] = useState(false)
  const [website, setWebsite] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!consent) {
      setError('Tenés que aceptar recibir comunicaciones.')
      return
    }
    setPending(true)
    const result = await subscribeMarketingPublicBrowser({
      email,
      firstName: firstName.trim() || null,
      tagSlug,
      consent: true,
      website: website || undefined,
    })
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSuccess(true)
  }

  if (success) {
    return (
      <Alert tone="success">
        Listo. Revisá tu correo — ya estás en la lista.
      </Alert>
    )
  }

  return (
    <form
      onSubmit={onSubmit}
      className="relative space-y-4 rounded-2xl border border-border bg-surface p-6"
      aria-labelledby={`${idPrefix}-heading`}
      noValidate
    >
      <div>
        <h2
          id={`${idPrefix}-heading`}
          className="text-xl font-semibold tracking-tight"
        >
          {heading}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{lead}</p>
      </div>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <Field label="Nombre (opcional)" htmlFor={`${idPrefix}-name`}>
        <Input
          id={`${idPrefix}-name`}
          name="firstName"
          autoComplete="given-name"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          disabled={pending}
        />
      </Field>

      <Field label="Correo electrónico" htmlFor={`${idPrefix}-email`}>
        <Input
          id={`${idPrefix}-email`}
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={pending}
        />
      </Field>

      {/* Honeypot — leave empty */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
        <label htmlFor={`${idPrefix}-website`}>Sitio web</label>
        <input
          id={`${idPrefix}-website`}
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="flex items-start gap-3">
        <input
          id={`${idPrefix}-consent`}
          name="consent"
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          disabled={pending}
          className="mt-1 h-4 w-4 rounded border-border"
          required
        />
        <label
          htmlFor={`${idPrefix}-consent`}
          className="text-sm leading-6 text-muted-foreground"
        >
          Acepto recibir recursos y novedades de Spanish2Go. Puedo darme de baja
          cuando quiera.
        </label>
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? 'Enviando…' : submitLabel}
      </Button>
    </form>
  )
}
