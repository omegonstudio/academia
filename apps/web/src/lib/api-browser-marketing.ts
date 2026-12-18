/**
 * Browser helpers for marketing admin + public subscribe/blog.
 */

import {
  blogCoverUploadResponseSchema,
  blogPostListResponseSchema,
  blogPostResponseSchema,
  createBlogCoverUploadRequestSchema,
  createBlogPostRequestSchema,
  createMarketingCampaignRequestSchema,
  createMarketingContactRequestSchema,
  createMarketingTagRequestSchema,
  importMarketingContactsRequestSchema,
  importMarketingContactsResponseSchema,
  marketingCampaignListResponseSchema,
  marketingCampaignResponseSchema,
  marketingContactListResponseSchema,
  marketingContactResponseSchema,
  marketingTagListResponseSchema,
  publicBlogPostListResponseSchema,
  publicBlogPostResponseSchema,
  publicMarketingSubscribeRequestSchema,
  publicMarketingSubscribeResponseSchema,
  sendMarketingCampaignResponseSchema,
  updateBlogPostRequestSchema,
  updateMarketingCampaignRequestSchema,
  updateMarketingContactRequestSchema,
  type BlogPost,
  type CreateBlogPostRequest,
  type CreateMarketingCampaignRequest,
  type CreateMarketingContactRequest,
  type CreateMarketingTagRequest,
  type ImportMarketingContactsRequest,
  type ImportMarketingContactsResponse,
  type MarketingCampaign,
  type MarketingContact,
  type MarketingTag,
  type PublicBlogPost,
  type PublicBlogPostSummary,
  type PublicMarketingSubscribeRequest,
  type UpdateBlogPostRequest,
  type UpdateMarketingCampaignRequest,
  type UpdateMarketingContactRequest,
} from '@academia/shared'
import type { BrowserApiResult } from './api-browser'

async function marketingFetch(
  path: string,
  init?: RequestInit,
): Promise<Response> {
  return fetch(`/api${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  })
}

function err(status: number, fallback: string): string {
  if (status === 401) return 'Tu sesión expiró. Volvé a iniciar sesión.'
  if (status === 403) return 'No tenés permiso para esta acción.'
  if (status === 404) return 'No encontramos ese recurso.'
  if (status === 409) return 'Ese recurso ya existe o hay un conflicto.'
  if (status === 400) return 'Revisá los datos e intentá de nuevo.'
  if (status === 429) return 'Demasiados intentos. Esperá un momento.'
  return fallback
}

export async function listMarketingTagsBrowser(): Promise<
  BrowserApiResult<MarketingTag[]>
> {
  try {
    const response = await marketingFetch('/marketing/tags')
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos cargar los tags.'),
      }
    }
    const parsed = marketingTagListResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.tags }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function createMarketingTagBrowser(
  body: CreateMarketingTagRequest,
): Promise<BrowserApiResult<MarketingTag>> {
  const validated = createMarketingTagRequestSchema.safeParse(body)
  if (!validated.success) {
    return { ok: false, status: 400, message: 'Slug o nombre inválidos.' }
  }
  try {
    const response = await marketingFetch('/marketing/tags', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    })
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos crear el tag.'),
      }
    }
    const json: unknown = await response.json()
    const tag =
      json && typeof json === 'object' && 'tag' in json
        ? (json as { tag: MarketingTag }).tag
        : null
    if (!tag) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: tag }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function listMarketingContactsBrowser(): Promise<
  BrowserApiResult<MarketingContact[]>
> {
  try {
    const response = await marketingFetch('/marketing/contacts')
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos cargar contactos.'),
      }
    }
    const parsed = marketingContactListResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.contacts }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function createMarketingContactBrowser(
  body: CreateMarketingContactRequest,
): Promise<BrowserApiResult<MarketingContact>> {
  const validated = createMarketingContactRequestSchema.safeParse(body)
  if (!validated.success) {
    return { ok: false, status: 400, message: 'Email inválido.' }
  }
  try {
    const response = await marketingFetch('/marketing/contacts', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    })
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos crear el contacto.'),
      }
    }
    const parsed = marketingContactResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.contact }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function exportMarketingContactsBrowser(): Promise<
  BrowserApiResult<Blob>
> {
  try {
    const response = await marketingFetch('/marketing/contacts/export')
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos exportar contactos.'),
      }
    }
    return { ok: true, data: await response.blob() }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function downloadMarketingContactsTemplateBrowser(): Promise<
  BrowserApiResult<Blob>
> {
  try {
    const response = await marketingFetch(
      '/marketing/contacts/import-template',
    )
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos bajar la plantilla.'),
      }
    }
    return { ok: true, data: await response.blob() }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function importMarketingContactsBrowser(
  body: ImportMarketingContactsRequest,
): Promise<BrowserApiResult<ImportMarketingContactsResponse>> {
  const validated = importMarketingContactsRequestSchema.safeParse(body)
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'El archivo no tiene filas válidas para importar.',
    }
  }
  try {
    const response = await marketingFetch('/marketing/contacts/import', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    })
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos importar contactos.'),
      }
    }
    const parsed = importMarketingContactsResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function updateMarketingContactBrowser(
  id: string,
  body: UpdateMarketingContactRequest,
): Promise<BrowserApiResult<MarketingContact>> {
  const validated = updateMarketingContactRequestSchema.safeParse(body)
  if (!validated.success) {
    return { ok: false, status: 400, message: 'Datos inválidos.' }
  }
  try {
    const response = await marketingFetch(
      `/marketing/contacts/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(validated.data),
      },
    )
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos actualizar el contacto.'),
      }
    }
    const parsed = marketingContactResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.contact }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function listMarketingCampaignsBrowser(): Promise<
  BrowserApiResult<MarketingCampaign[]>
> {
  try {
    const response = await marketingFetch('/marketing/campaigns')
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos cargar campañas.'),
      }
    }
    const parsed = marketingCampaignListResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.campaigns }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function createMarketingCampaignBrowser(
  body: CreateMarketingCampaignRequest,
): Promise<BrowserApiResult<MarketingCampaign>> {
  const validated = createMarketingCampaignRequestSchema.safeParse(body)
  if (!validated.success) {
    return { ok: false, status: 400, message: 'Datos inválidos.' }
  }
  try {
    const response = await marketingFetch('/marketing/campaigns', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    })
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos crear la campaña.'),
      }
    }
    const parsed = marketingCampaignResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.campaign }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function updateMarketingCampaignBrowser(
  id: string,
  body: UpdateMarketingCampaignRequest,
): Promise<BrowserApiResult<MarketingCampaign>> {
  const validated = updateMarketingCampaignRequestSchema.safeParse(body)
  if (!validated.success) {
    return { ok: false, status: 400, message: 'Datos inválidos.' }
  }
  try {
    const response = await marketingFetch(
      `/marketing/campaigns/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(validated.data),
      },
    )
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos actualizar la campaña.'),
      }
    }
    const parsed = marketingCampaignResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.campaign }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function sendMarketingCampaignBrowser(
  id: string,
): Promise<BrowserApiResult<MarketingCampaign>> {
  try {
    const response = await marketingFetch(
      `/marketing/campaigns/${encodeURIComponent(id)}/send`,
      { method: 'POST' },
    )
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos enviar la campaña.'),
      }
    }
    const parsed = sendMarketingCampaignResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.campaign }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function prepareBlogPostFromCampaignBrowser(
  id: string,
): Promise<BrowserApiResult<BlogPost>> {
  try {
    const response = await marketingFetch(
      `/marketing/campaigns/${encodeURIComponent(id)}/prepare-blog-post`,
      { method: 'POST' },
    )
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos preparar el post.'),
      }
    }
    const parsed = blogPostResponseSchema.safeParse(await response.json())
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.post }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function listMarketingBlogPostsBrowser(): Promise<
  BrowserApiResult<BlogPost[]>
> {
  try {
    const response = await marketingFetch('/marketing/blog-posts')
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos cargar el blog.'),
      }
    }
    const parsed = blogPostListResponseSchema.safeParse(await response.json())
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.posts }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function createMarketingBlogPostBrowser(
  body: CreateBlogPostRequest,
): Promise<BrowserApiResult<BlogPost>> {
  const validated = createBlogPostRequestSchema.safeParse(body)
  if (!validated.success) {
    return { ok: false, status: 400, message: 'Datos inválidos.' }
  }
  try {
    const response = await marketingFetch('/marketing/blog-posts', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    })
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos crear el post.'),
      }
    }
    const parsed = blogPostResponseSchema.safeParse(await response.json())
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.post }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function updateMarketingBlogPostBrowser(
  id: string,
  body: UpdateBlogPostRequest,
): Promise<BrowserApiResult<BlogPost>> {
  const validated = updateBlogPostRequestSchema.safeParse(body)
  if (!validated.success) {
    return { ok: false, status: 400, message: 'Datos inválidos.' }
  }
  try {
    const response = await marketingFetch(
      `/marketing/blog-posts/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(validated.data),
      },
    )
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos actualizar el post.'),
      }
    }
    const parsed = blogPostResponseSchema.safeParse(await response.json())
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.post }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function uploadMarketingBlogCoverBrowser(
  postId: string,
  file: File,
): Promise<BrowserApiResult<BlogPost>> {
  const body = {
    mimeType: file.type,
    sizeBytes: file.size,
    originalFilename: file.name,
  }
  const validated = createBlogCoverUploadRequestSchema.safeParse(body)
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Usá una imagen JPEG, PNG o WebP de hasta 5 MB.',
    }
  }
  try {
    const intent = await marketingFetch(
      `/marketing/blog-posts/${encodeURIComponent(postId)}/cover/upload`,
      { method: 'POST', body: JSON.stringify(validated.data) },
    )
    if (!intent.ok) {
      return {
        ok: false,
        status: intent.status,
        message: err(intent.status, 'No pudimos iniciar el upload.'),
      }
    }
    const upload = blogCoverUploadResponseSchema.safeParse(await intent.json())
    if (!upload.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    const put = await fetch(upload.data.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type },
      body: file,
    })
    if (!put.ok) {
      return {
        ok: false,
        status: put.status,
        message: 'No pudimos subir la imagen al almacenamiento.',
      }
    }
    const complete = await marketingFetch(
      `/marketing/blog-posts/${encodeURIComponent(postId)}/cover/complete`,
      { method: 'POST', body: '{}' },
    )
    if (!complete.ok) {
      return {
        ok: false,
        status: complete.status,
        message: err(complete.status, 'No pudimos confirmar la portada.'),
      }
    }
    const parsed = blogPostResponseSchema.safeParse(await complete.json())
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.post }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function clearMarketingBlogCoverBrowser(
  postId: string,
): Promise<BrowserApiResult<BlogPost>> {
  try {
    const response = await marketingFetch(
      `/marketing/blog-posts/${encodeURIComponent(postId)}/cover`,
      { method: 'DELETE' },
    )
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos quitar la portada.'),
      }
    }
    const parsed = blogPostResponseSchema.safeParse(await response.json())
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.post }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function subscribeMarketingPublicBrowser(
  body: PublicMarketingSubscribeRequest,
): Promise<BrowserApiResult<true>> {
  const validated = publicMarketingSubscribeRequestSchema.safeParse(body)
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá el correo y el consentimiento.',
    }
  }
  try {
    const response = await marketingFetch('/public/marketing/subscribe', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    })
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos registrar la suscripción.'),
      }
    }
    const parsed = publicMarketingSubscribeResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: true }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function listPublicBlogPostsBrowser(): Promise<
  BrowserApiResult<PublicBlogPostSummary[]>
> {
  try {
    const response = await marketingFetch('/public/blog')
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No pudimos cargar el blog.'),
      }
    }
    const parsed = publicBlogPostListResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.posts }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}

export async function getPublicBlogPostBrowser(
  slug: string,
): Promise<BrowserApiResult<PublicBlogPost>> {
  try {
    const response = await marketingFetch(
      `/public/blog/${encodeURIComponent(slug)}`,
    )
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: err(response.status, 'No encontramos ese artículo.'),
      }
    }
    const parsed = publicBlogPostResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return { ok: false, status: 500, message: 'Respuesta inválida.' }
    }
    return { ok: true, data: parsed.data.post }
  } catch {
    return { ok: false, status: 0, message: 'No pudimos conectar.' }
  }
}
