/**
 * Server-side helpers for the public blog (sitemap + RSC pages).
 */

import {
  publicBlogPostListResponseSchema,
  publicBlogPostResponseSchema,
  publicBlogSlugsResponseSchema,
  type PublicBlogPost,
  type PublicBlogPostSummary,
} from '@academia/shared'

function apiBase(): string {
  return (
    process.env['API_INTERNAL_URL']?.replace(/\/$/, '') ??
    'http://localhost:4000'
  )
}

export async function listPublishedBlogSlugs(): Promise<string[]> {
  try {
    const response = await fetch(`${apiBase()}/public/blog/slugs`, {
      next: { revalidate: 300 },
    })
    if (!response.ok) return []
    const parsed = publicBlogSlugsResponseSchema.safeParse(
      await response.json(),
    )
    return parsed.success ? parsed.data.slugs : []
  } catch {
    return []
  }
}

export async function listPublishedBlogPosts(): Promise<
  PublicBlogPostSummary[]
> {
  try {
    const response = await fetch(`${apiBase()}/public/blog`, {
      next: { revalidate: 60 },
    })
    if (!response.ok) return []
    const parsed = publicBlogPostListResponseSchema.safeParse(
      await response.json(),
    )
    return parsed.success ? parsed.data.posts : []
  } catch {
    return []
  }
}

export async function getPublishedBlogPost(
  slug: string,
): Promise<PublicBlogPost | null> {
  try {
    const response = await fetch(
      `${apiBase()}/public/blog/${encodeURIComponent(slug)}`,
      { next: { revalidate: 60 } },
    )
    if (!response.ok) return null
    const parsed = publicBlogPostResponseSchema.safeParse(
      await response.json(),
    )
    return parsed.success ? parsed.data.post : null
  } catch {
    return null
  }
}

export async function listPublishedBlogPostsByTag(
  tagSlug: string,
): Promise<PublicBlogPostSummary[]> {
  try {
    const response = await fetch(
      `${apiBase()}/public/blog/tag/${encodeURIComponent(tagSlug)}`,
      { next: { revalidate: 60 } },
    )
    if (!response.ok) return []
    const parsed = publicBlogPostListResponseSchema.safeParse(
      await response.json(),
    )
    return parsed.success ? parsed.data.posts : []
  } catch {
    return []
  }
}
