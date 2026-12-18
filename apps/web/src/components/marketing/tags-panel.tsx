'use client'

import { useState, type FormEvent } from 'react'
import type { MarketingTag } from '@academia/shared'
import { Alert, Button, Field, Input } from '@/components/ui/primitives'
import { createMarketingTagBrowser } from '@/lib/api-browser-marketing'

type Props = {
  tags: MarketingTag[]
  pending?: boolean
  onCreated: () => void | Promise<void>
  idPrefix?: string
}

/**
 * Shared taxonomy editor (contacts, campaigns, blog).
 */
export function MarketingTagsPanel({
  tags,
  pending = false,
  onCreated,
  idPrefix = 'mkt-tag',
}: Props) {
  const [slug, setSlug] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setSuccess(null)
    const result = await createMarketingTagBrowser({
      slug: slug.trim(),
      name: name.trim(),
    })
    setBusy(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSlug('')
    setName('')
    setSuccess(`Tag “${result.data.name}” creado.`)
    await onCreated()
  }

  const disabled = pending || busy

  return (
    <section
      className="space-y-4 rounded-xl border border-border p-5"
      aria-labelledby={`${idPrefix}-heading`}
    >
      <div>
        <h2 id={`${idPrefix}-heading`} className="text-lg font-semibold">
          Tags
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Taxonomía compartida con contactos, campañas y blog (p. ej. Nivel A /
          B / C).
        </p>
      </div>

      {error ? <Alert tone="danger">{error}</Alert> : null}
      {success ? <Alert tone="success">{success}</Alert> : null}

      <ul className="flex flex-wrap gap-2">
        {tags.length === 0 ? (
          <li className="text-sm text-muted-foreground">Sin tags todavía.</li>
        ) : (
          tags.map((tag) => (
            <li
              key={tag.id}
              className="rounded-lg border border-border bg-surface-muted px-3 py-1.5 text-sm"
            >
              <span className="font-medium">{tag.name}</span>
              <span className="ml-2 text-xs text-muted-foreground">
                {tag.slug}
              </span>
            </li>
          ))
        )}
      </ul>

      <form
        onSubmit={onSubmit}
        className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <Field label="Slug" htmlFor={`${idPrefix}-slug`} hint="kebab-case">
          <Input
            id={`${idPrefix}-slug`}
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            disabled={disabled}
            placeholder="nivel-a"
          />
        </Field>
        <Field label="Nombre" htmlFor={`${idPrefix}-name`}>
          <Input
            id={`${idPrefix}-name`}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={disabled}
            placeholder="Nivel A"
          />
        </Field>
        <Button type="submit" variant="secondary" disabled={disabled}>
          {busy ? 'Creando…' : 'Crear tag'}
        </Button>
      </form>
    </section>
  )
}
