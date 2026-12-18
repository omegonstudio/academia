'use client'

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import type { BlogPost, MarketingTag } from '@academia/shared'
import { DashboardShell, PageHeader } from '@/components/dashboard-shell'
import { useSessionUser } from '@/components/session-provider'
import {
  Alert,
  Badge,
  Button,
  Field,
  Input,
  Select,
  Textarea,
} from '@/components/ui/primitives'
import { MarketingTagsPanel } from '@/components/marketing/tags-panel'
import {
  clearMarketingBlogCoverBrowser,
  createMarketingBlogPostBrowser,
  listMarketingBlogPostsBrowser,
  listMarketingTagsBrowser,
  updateMarketingBlogPostBrowser,
  uploadMarketingBlogCoverBrowser,
} from '@/lib/api-browser-marketing'
import { canAccessMarketingUi } from '@/lib/auth-shell'

function emptyForm() {
  return {
    slug: '',
    title: '',
    excerpt: '',
    bodyMarkdown: '',
    status: 'DRAFT' as 'DRAFT' | 'PUBLISHED',
    authorName: '',
    tagIds: [] as string[],
  }
}

/**
 * Admin CRUD for public blog posts (shared MarketingTag taxonomy).
 * Create/edit in one form; cover upload after the post has an id.
 */
export default function MarketingBlogAdminPage() {
  const user = useSessionUser()
  const allowed = canAccessMarketingUi(user.role)

  const [posts, setPosts] = useState<BlogPost[]>([])
  const [tags, setTags] = useState<MarketingTag[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null)
  const [pendingCoverFile, setPendingCoverFile] = useState<File | null>(null)
  const pendingCoverObjectUrl = useMemo(
    () => (pendingCoverFile ? URL.createObjectURL(pendingCoverFile) : null),
    [pendingCoverFile],
  )

  useEffect(() => {
    return () => {
      if (pendingCoverObjectUrl) URL.revokeObjectURL(pendingCoverObjectUrl)
    }
  }, [pendingCoverObjectUrl])

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    const [p, t] = await Promise.all([
      listMarketingBlogPostsBrowser(),
      listMarketingTagsBrowser(),
    ])
    setLoading(false)
    if (!p.ok) {
      setError(p.message)
      return
    }
    if (!t.ok) {
      setError(t.message)
      return
    }
    setPosts(p.data)
    setTags(t.data)
  }, [])

  useEffect(() => {
    if (allowed) void reload()
    else setLoading(false)
  }, [allowed, reload])

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm())
    setCoverPreviewUrl(null)
    setPendingCoverFile(null)
  }

  function startEdit(post: BlogPost) {
    setEditingId(post.id)
    setForm({
      slug: post.slug,
      title: post.title,
      excerpt: post.excerpt,
      bodyMarkdown: post.bodyMarkdown,
      status: post.status,
      authorName: post.authorName ?? '',
      tagIds: [...post.tagIds],
    })
    setCoverPreviewUrl(post.coverUrl)
    setPendingCoverFile(null)
    setSuccess(null)
    setError(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    setSuccess(null)

    const payload = {
      slug: form.slug,
      title: form.title,
      excerpt: form.excerpt,
      bodyMarkdown: form.bodyMarkdown,
      status: form.status,
      authorName: form.authorName.trim() || null,
      tagIds: form.tagIds,
    }

    let postId = editingId
    let result

    if (editingId) {
      result = await updateMarketingBlogPostBrowser(editingId, payload)
    } else {
      result = await createMarketingBlogPostBrowser(payload)
    }

    if (!result.ok) {
      setPending(false)
      setError(result.message)
      return
    }

    postId = result.data.id
    let coverResult: Awaited<
      ReturnType<typeof uploadMarketingBlogCoverBrowser>
    > | null = null

    if (pendingCoverFile && postId) {
      coverResult = await uploadMarketingBlogCoverBrowser(
        postId,
        pendingCoverFile,
      )
      if (!coverResult.ok) {
        setPending(false)
        setError(
          `Post guardado, pero la portada falló: ${coverResult.message}`,
        )
        await reload()
        setEditingId(postId)
        setCoverPreviewUrl(result.data.coverUrl)
        setPendingCoverFile(null)
        return
      }
    }

    setPending(false)
    setSuccess(editingId ? 'Post actualizado.' : 'Post guardado.')
    resetForm()
    await reload()
  }

  async function setPostStatus(post: BlogPost, next: 'DRAFT' | 'PUBLISHED') {
    setPending(true)
    setError(null)
    const result = await updateMarketingBlogPostBrowser(post.id, {
      status: next,
    })
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSuccess(
      next === 'PUBLISHED' ? 'Post publicado.' : 'Post vuelto a borrador.',
    )
    await reload()
  }

  async function removeCover() {
    if (!editingId) {
      setPendingCoverFile(null)
      setCoverPreviewUrl(null)
      return
    }
    setPending(true)
    setError(null)
    const result = await clearMarketingBlogCoverBrowser(editingId)
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setCoverPreviewUrl(null)
    setPendingCoverFile(null)
    setSuccess('Portada eliminada.')
    await reload()
  }

  function toggleTag(tagId: string) {
    setForm((prev) => ({
      ...prev,
      tagIds: prev.tagIds.includes(tagId)
        ? prev.tagIds.filter((id) => id !== tagId)
        : [...prev.tagIds, tagId],
    }))
  }

  if (!allowed) {
    return (
      <DashboardShell title="Blog">
        <Alert tone="danger">
          Solo Super Admin y Directora pueden gestionar el blog.
        </Alert>
      </DashboardShell>
    )
  }

  return (
    <DashboardShell title="Blog">
      <PageHeader
        title="Blog"
        description="Posts públicos indexables. Los borradores no aparecen en /blog ni en el sitemap."
      />
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {success ? <Alert tone="success">{success}</Alert> : null}

      <div className="mt-6">
        <MarketingTagsPanel
          tags={tags}
          pending={pending || loading}
          onCreated={reload}
          idPrefix="blog-tags"
        />
      </div>

      <form
        onSubmit={onSubmit}
        className="mt-6 space-y-4 rounded-xl border border-border p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">
            {editingId ? 'Editar post' : 'Nuevo post'}
          </h2>
          {editingId ? (
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={resetForm}
            >
              Cancelar edición
            </Button>
          ) : null}
        </div>

        <Field label="Slug" htmlFor="blog-slug">
          <Input
            id="blog-slug"
            required
            value={form.slug}
            onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
            disabled={pending}
            placeholder="mi-articulo"
          />
        </Field>
        <Field label="Título" htmlFor="blog-title">
          <Input
            id="blog-title"
            required
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            disabled={pending}
          />
        </Field>
        <Field label="Extracto" htmlFor="blog-excerpt">
          <Textarea
            id="blog-excerpt"
            required
            rows={2}
            value={form.excerpt}
            onChange={(e) =>
              setForm((f) => ({ ...f, excerpt: e.target.value }))
            }
            disabled={pending}
          />
        </Field>
        <Field label="Autor (opcional)" htmlFor="blog-author">
          <Input
            id="blog-author"
            value={form.authorName}
            onChange={(e) =>
              setForm((f) => ({ ...f, authorName: e.target.value }))
            }
            disabled={pending}
            placeholder="Nombre que aparece en la card"
            maxLength={120}
          />
        </Field>
        <Field label="Cuerpo (Markdown / texto)" htmlFor="blog-body">
          <Textarea
            id="blog-body"
            required
            rows={10}
            value={form.bodyMarkdown}
            onChange={(e) =>
              setForm((f) => ({ ...f, bodyMarkdown: e.target.value }))
            }
            disabled={pending}
          />
        </Field>
        <Field label="Estado" htmlFor="blog-status">
          <Select
            id="blog-status"
            value={form.status}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                status: e.target.value as 'DRAFT' | 'PUBLISHED',
              }))
            }
            disabled={pending}
          >
            <option value="DRAFT">Borrador</option>
            <option value="PUBLISHED">Publicado</option>
          </Select>
        </Field>

        <div>
          <p className="mb-2 text-sm font-medium">Portada (opcional)</p>
          {pendingCoverObjectUrl || coverPreviewUrl ? (
            <div className="mb-3 overflow-hidden rounded-xl border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pendingCoverObjectUrl ?? coverPreviewUrl ?? ''}
                alt=""
                className="aspect-[16/10] w-full max-w-md object-cover"
              />
            </div>
          ) : (
            <p className="mb-3 text-sm text-muted-foreground">
              Sin portada: la card pública no reserva espacio vacío.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex">
              <span className="sr-only">Elegir portada</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={pending}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (!file) return
                  setPendingCoverFile(file)
                }}
              />
              <span className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold transition hover:bg-surface-muted">
                {coverPreviewUrl || pendingCoverFile
                  ? 'Cambiar imagen'
                  : 'Subir imagen'}
              </span>
            </label>
            {coverPreviewUrl || pendingCoverFile ? (
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => void removeCover()}
              >
                Quitar portada
              </Button>
            ) : null}
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">
            Tags del post (nivel A/B/C, tema, etc.)
          </legend>
          {tags.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Creá un tag arriba para asignarlo al post.
            </p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {tags.map((tag) => (
                <li key={tag.id} className="flex items-center gap-2">
                  <input
                    id={`blog-tag-${tag.id}`}
                    type="checkbox"
                    checked={form.tagIds.includes(tag.id)}
                    onChange={() => toggleTag(tag.id)}
                    disabled={pending}
                  />
                  <label htmlFor={`blog-tag-${tag.id}`} className="text-sm">
                    {tag.name}{' '}
                    <span className="text-muted-foreground">({tag.slug})</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </fieldset>
        <Button type="submit" disabled={pending}>
          {editingId ? 'Guardar cambios' : 'Guardar'}
        </Button>
      </form>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Posts</h2>
        {loading ? (
          <p className="mt-4 text-sm text-muted-foreground">Cargando…</p>
        ) : posts.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">Sin posts.</p>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {posts.map((post) => (
              <li
                key={post.id}
                className="overflow-hidden rounded-xl border border-border"
              >
                {post.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={post.coverUrl}
                    alt=""
                    className="aspect-[16/10] w-full object-cover"
                  />
                ) : null}
                <div className="flex flex-col gap-3 p-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{post.title}</p>
                      <Badge
                        tone={post.status === 'PUBLISHED' ? 'success' : 'neutral'}
                      >
                        {post.status === 'PUBLISHED' ? 'Publicado' : 'Borrador'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      /blog/{post.slug}
                      {post.authorName ? ` · ${post.authorName}` : ''}
                      {post.tags.length
                        ? ` · ${post.tags.map((t) => t.name).join(', ')}`
                        : ''}
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                      {post.excerpt}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={pending}
                      onClick={() => startEdit(post)}
                    >
                      Editar
                    </Button>
                    {post.status === 'DRAFT' ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={pending}
                        onClick={() => void setPostStatus(post, 'PUBLISHED')}
                      >
                        Publicar
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={pending}
                        onClick={() => void setPostStatus(post, 'DRAFT')}
                      >
                        Despublicar
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </DashboardShell>
  )
}
