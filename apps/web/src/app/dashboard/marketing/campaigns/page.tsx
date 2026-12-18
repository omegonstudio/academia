'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import type { MarketingCampaign, MarketingTag } from '@academia/shared'
import { DashboardShell, PageHeader } from '@/components/dashboard-shell'
import { useSessionUser } from '@/components/session-provider'
import {
  Alert,
  Button,
  Field,
  Input,
  Select,
  Textarea,
} from '@/components/ui/primitives'
import {
  createMarketingCampaignBrowser,
  listMarketingCampaignsBrowser,
  listMarketingTagsBrowser,
  prepareBlogPostFromCampaignBrowser,
  sendMarketingCampaignBrowser,
} from '@/lib/api-browser-marketing'
import { canAccessMarketingUi } from '@/lib/auth-shell'

function statusLabel(status: MarketingCampaign['status']): string {
  switch (status) {
    case 'DRAFT':
      return 'Borrador'
    case 'SENT':
      return 'Enviado'
    case 'FAILED':
      return 'Error'
    default:
      return status
  }
}

/**
 * Campaign list + draft/send (Mailchimp-lite).
 */
export default function MarketingCampaignsPage() {
  const user = useSessionUser()
  const allowed = canAccessMarketingUi(user.role)

  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>([])
  const [tags, setTags] = useState<MarketingTag[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [bodyText, setBodyText] = useState('')
  const [tagId, setTagId] = useState('')

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    const [c, t] = await Promise.all([
      listMarketingCampaignsBrowser(),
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
    setCampaigns(c.data)
    setTags(t.data)
  }, [])

  useEffect(() => {
    if (allowed) void reload()
    else setLoading(false)
  }, [allowed, reload])

  if (!allowed) {
    return (
      <DashboardShell title="Campañas">
        <Alert tone="danger">
          Solo Super Admin y Directora pueden gestionar campañas.
        </Alert>
      </DashboardShell>
    )
  }

  async function onCreate(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    setSuccess(null)
    const result = await createMarketingCampaignBrowser({
      title,
      subject,
      bodyText,
      tagId: tagId || null,
    })
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setTitle('')
    setSubject('')
    setBodyText('')
    setTagId('')
    setSuccess('Campaña creada en borrador.')
    await reload()
  }

  async function onSend(id: string) {
    if (!window.confirm('¿Enviar esta campaña a los contactos suscritos?')) {
      return
    }
    setPending(true)
    setError(null)
    setSuccess(null)
    const result = await sendMarketingCampaignBrowser(id)
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSuccess(
      `Envío terminado: ${result.data.sentCount} ok, ${result.data.failedCount} fallos (${statusLabel(result.data.status)}).`,
    )
    await reload()
  }

  async function onPrepareBlog(id: string) {
    setPending(true)
    setError(null)
    setSuccess(null)
    const result = await prepareBlogPostFromCampaignBrowser(id)
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSuccess(
      `Post de blog en borrador: “${result.data.title}” (slug ${result.data.slug}).`,
    )
  }

  return (
    <DashboardShell title="Campañas">
      <PageHeader
        title="Campañas"
        description="Borradores y envíos por email (Resend). Destinatarios = suscritos con el tag."
      />
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {success ? <Alert tone="success">{success}</Alert> : null}

      <form
        onSubmit={onCreate}
        className="mt-6 space-y-4 rounded-xl border border-border p-5"
      >
        <h2 className="text-lg font-semibold">Nueva campaña</h2>
        <Field label="Título interno" htmlFor="camp-title">
          <Input
            id="camp-title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={pending}
          />
        </Field>
        <Field label="Asunto del email" htmlFor="camp-subject">
          <Input
            id="camp-subject"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            disabled={pending}
          />
        </Field>
        <Field label="Cuerpo (texto)" htmlFor="camp-body">
          <Textarea
            id="camp-body"
            required
            rows={8}
            value={bodyText}
            onChange={(e) => setBodyText(e.target.value)}
            disabled={pending}
          />
        </Field>
        <Field
          label="Tag de audiencia (opcional)"
          htmlFor="camp-tag"
          hint="Vacío = todos los suscritos"
        >
          <Select
            id="camp-tag"
            value={tagId}
            onChange={(e) => setTagId(e.target.value)}
            disabled={pending}
          >
            <option value="">Todos los suscritos</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name}
              </option>
            ))}
          </Select>
        </Field>
        <Button type="submit" disabled={pending}>
          Guardar borrador
        </Button>
      </form>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Lista</h2>
        {loading ? (
          <p className="mt-4 text-sm text-muted-foreground">Cargando…</p>
        ) : campaigns.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No hay campañas todavía.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Asunto</th>
                  <th className="py-2 pr-3 font-medium">Tag</th>
                  <th className="py-2 pr-3 font-medium">Estado</th>
                  <th className="py-2 pr-3 font-medium">Fecha</th>
                  <th className="py-2 font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((campaign) => (
                  <tr key={campaign.id} className="border-b border-border/70">
                    <td className="py-3 pr-3">
                      <div className="font-medium">{campaign.subject}</div>
                      <div className="text-xs text-muted-foreground">
                        {campaign.title}
                        {campaign.status !== 'DRAFT'
                          ? ` · ${campaign.sentCount} ok / ${campaign.failedCount} error`
                          : null}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      {campaign.tag?.name ?? 'Todos'}
                    </td>
                    <td className="py-3 pr-3">
                      {statusLabel(campaign.status)}
                    </td>
                    <td className="py-3 pr-3">
                      {campaign.sentAt
                        ? new Date(campaign.sentAt).toLocaleString('es-AR')
                        : new Date(campaign.createdAt).toLocaleString('es-AR')}
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-2">
                        {(campaign.status === 'DRAFT' ||
                          campaign.status === 'FAILED') && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={pending}
                            onClick={() => void onSend(campaign.id)}
                          >
                            Enviar
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={pending}
                          onClick={() => void onPrepareBlog(campaign.id)}
                        >
                          Preparar post
                        </Button>
                      </div>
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
