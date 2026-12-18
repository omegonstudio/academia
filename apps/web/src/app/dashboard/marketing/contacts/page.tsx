'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react'
import type { MarketingContact, MarketingTag } from '@academia/shared'
import { DashboardShell, PageHeader } from '@/components/dashboard-shell'
import { useSessionUser } from '@/components/session-provider'
import { MarketingTagsPanel } from '@/components/marketing/tags-panel'
import { Alert, Button, Field, Input, Select } from '@/components/ui/primitives'
import {
  createMarketingContactBrowser,
  downloadMarketingContactsTemplateBrowser,
  exportMarketingContactsBrowser,
  importMarketingContactsBrowser,
  listMarketingContactsBrowser,
  listMarketingTagsBrowser,
  updateMarketingContactBrowser,
} from '@/lib/api-browser-marketing'
import { canAccessMarketingUi } from '@/lib/auth-shell'
import { parseContactsSpreadsheet } from '@/lib/marketing-contact-file'

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

/**
 * Marketing contacts + tags (SUPER_ADMIN / DIRECTOR).
 */
export default function MarketingContactsPage() {
  const user = useSessionUser()
  const allowed = canAccessMarketingUi(user.role)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [contacts, setContacts] = useState<MarketingContact[]>([])
  const [tags, setTags] = useState<MarketingTag[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [pending, setPending] = useState(false)
  const [importPending, setImportPending] = useState(false)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    const [c, t] = await Promise.all([
      listMarketingContactsBrowser(),
      listMarketingTagsBrowser(),
    ])
    setLoading(false)
    if (!c.ok) {
      setError(c.message)
      return
    }
    if (!t.ok) {
      setError(t.message)
      return
    }
    setContacts(c.data)
    setTags(t.data)
  }, [])

  useEffect(() => {
    if (allowed) void reload()
    else setLoading(false)
  }, [allowed, reload])

  if (!allowed) {
    return (
      <DashboardShell title="Marketing">
        <Alert tone="danger">
          Solo Super Admin y Directora pueden gestionar marketing.
        </Alert>
      </DashboardShell>
    )
  }

  async function onCreateContact(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    setSuccess(null)
    const result = await createMarketingContactBrowser({
      email,
      firstName: firstName.trim() || null,
      tagIds: selectedTagIds,
      source: 'admin',
    })
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setEmail('')
    setFirstName('')
    setSelectedTagIds([])
    setSuccess('Contacto creado.')
    await reload()
  }

  async function toggleStatus(contact: MarketingContact) {
    setPending(true)
    setError(null)
    const next = contact.status === 'SUBSCRIBED' ? 'UNSUBSCRIBED' : 'SUBSCRIBED'
    const result = await updateMarketingContactBrowser(contact.id, {
      status: next,
    })
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    await reload()
  }

  function toggleTagSelection(tagId: string) {
    setSelectedTagIds((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : [...prev, tagId],
    )
  }

  async function onExport() {
    setPending(true)
    setError(null)
    setSuccess(null)
    const result = await exportMarketingContactsBrowser()
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    triggerBlobDownload(result.data, 'marketing-contacts.csv')
    setSuccess('Exportación CSV lista.')
  }

  async function onDownloadTemplate() {
    setPending(true)
    setError(null)
    setSuccess(null)
    const result = await downloadMarketingContactsTemplateBrowser()
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    triggerBlobDownload(result.data, 'marketing-contacts-template.csv')
    setSuccess('Plantilla descargada.')
  }

  async function onImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setImportPending(true)
    setError(null)
    setSuccess(null)

    const parsed = await parseContactsSpreadsheet(file)
    if (parsed.rows.length === 0) {
      setImportPending(false)
      setError(
        parsed.parseErrors[0] ??
          'No hay filas válidas en el archivo (email obligatorio).',
      )
      return
    }

    const result = await importMarketingContactsBrowser({ rows: parsed.rows })
    setImportPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }

    const parts = [
      `${result.data.created} creados`,
      `${result.data.updated} actualizados`,
    ]
    if (result.data.skipped > 0) {
      parts.push(`${result.data.skipped} omitidos`)
    }
    const clientHints =
      parsed.parseErrors.length > 0
        ? ` Avisos de lectura: ${parsed.parseErrors.slice(0, 3).join(' ')}`
        : ''
    const serverHints =
      result.data.errors.length > 0
        ? ` Errores de filas: ${result.data.errors
            .slice(0, 3)
            .map((e) => `#${e.row} ${e.message}`)
            .join('; ')}`
        : ''
    setSuccess(`Importación: ${parts.join(', ')}.${clientHints}${serverHints}`)
    await reload()
  }

  const busy = pending || importPending || loading

  return (
    <DashboardShell title="Contactos">
      <PageHeader
        title="Contactos"
        description="Lista de leads y tags compartidos con campañas y blog."
      />
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {success ? <Alert tone="success">{success}</Alert> : null}

      <section
        className="mt-6 space-y-3 rounded-xl border border-border p-5"
        aria-labelledby="mkt-import-export-heading"
      >
        <h2 id="mkt-import-export-heading" className="text-lg font-semibold">
          Importar / exportar
        </h2>
        <p className="text-sm text-muted-foreground">
          CSV o Excel (.xlsx / .xls). Columnas: email (obligatoria), firstName,
          status (SUBSCRIBED / UNSUBSCRIBED), tags (slugs separados por ;). Los
          tags desconocidos se crean. Máx. 2000 filas por importación.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => void onExport()}
          >
            Exportar CSV
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => void onDownloadTemplate()}
          >
            Descargar plantilla
          </Button>
          <Button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
          >
            {importPending ? 'Importando…' : 'Importar archivo'}
          </Button>
          <input
            ref={fileInputRef}
            id="mkt-import-file"
            type="file"
            accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            className="sr-only"
            tabIndex={-1}
            aria-label="Archivo CSV o Excel de contactos"
            disabled={busy}
            onChange={(e) => void onImportFile(e)}
          />
        </div>
      </section>

      <div className="mt-6">
        <MarketingTagsPanel
          tags={tags}
          pending={busy}
          onCreated={reload}
          idPrefix="contact-tags"
        />
      </div>

      <form
        onSubmit={onCreateContact}
        className="mt-6 space-y-4 rounded-xl border border-border p-5"
      >
        <h2 className="text-lg font-semibold">Alta manual</h2>
        <Field label="Correo" htmlFor="mkt-email">
          <Input
            id="mkt-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
          />
        </Field>
        <Field label="Nombre" htmlFor="mkt-name">
          <Input
            id="mkt-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            disabled={busy}
          />
        </Field>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Tags</legend>
          <ul className="grid gap-2 sm:grid-cols-2">
            {tags.map((tag) => (
              <li key={tag.id} className="flex items-center gap-2">
                <input
                  id={`tag-${tag.id}`}
                  type="checkbox"
                  checked={selectedTagIds.includes(tag.id)}
                  onChange={() => toggleTagSelection(tag.id)}
                  disabled={busy}
                />
                <label htmlFor={`tag-${tag.id}`} className="text-sm">
                  {tag.name}{' '}
                  <span className="text-muted-foreground">({tag.slug})</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        <Button type="submit" disabled={busy}>
          {pending ? 'Guardando…' : 'Crear contacto'}
        </Button>
      </form>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Lista</h2>
        {loading ? (
          <p className="mt-4 text-sm text-muted-foreground">Cargando…</p>
        ) : contacts.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Todavía no hay contactos.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Email</th>
                  <th className="py-2 pr-3 font-medium">Nombre</th>
                  <th className="py-2 pr-3 font-medium">Estado</th>
                  <th className="py-2 pr-3 font-medium">Tags</th>
                  <th className="py-2 font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((contact) => (
                  <tr key={contact.id} className="border-b border-border/70">
                    <td className="py-3 pr-3">{contact.email}</td>
                    <td className="py-3 pr-3">{contact.firstName ?? '—'}</td>
                    <td className="py-3 pr-3">
                      <Select
                        aria-label={`Estado de ${contact.email}`}
                        value={contact.status}
                        disabled={busy}
                        onChange={(e) => {
                          const status = e.target.value as
                            | 'SUBSCRIBED'
                            | 'UNSUBSCRIBED'
                          void updateMarketingContactBrowser(contact.id, {
                            status,
                          }).then((r) => {
                            if (!r.ok) setError(r.message)
                            else void reload()
                          })
                        }}
                      >
                        <option value="SUBSCRIBED">Suscrito</option>
                        <option value="UNSUBSCRIBED">Baja</option>
                      </Select>
                    </td>
                    <td className="py-3 pr-3">
                      {contact.tags.map((t) => t.name).join(', ') || '—'}
                    </td>
                    <td className="py-3">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => void toggleStatus(contact)}
                      >
                        {contact.status === 'SUBSCRIBED'
                          ? 'Dar de baja'
                          : 'Reactivar'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </DashboardShell>
  )
}
