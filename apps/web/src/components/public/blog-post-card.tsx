import Link from 'next/link'
import type { PublicBlogPostSummary } from '@academia/shared'

function authorInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]!.charAt(0)}${parts[parts.length - 1]!.charAt(0)}`.toUpperCase()
}

function formatCardDate(iso: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(new Date(iso))
}

/**
 * Public blog card (reference layout): optional cover, tag + date, title,
 * excerpt, optional author. No empty image slot when cover is missing.
 */
export function BlogPostCard({ post }: { post: PublicBlogPostSummary }) {
  const category = post.tags[0]?.name
  const href = `/blog/${post.slug}`

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_10px_28px_-18px_color-mix(in_oklab,var(--foreground)_35%,transparent)] transition hover:-translate-y-0.5 hover:border-primary/40 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      {post.coverUrl ? (
        <Link
          href={href}
          className="block aspect-[16/10] overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          tabIndex={-1}
          aria-hidden
        >
          {/* Signed S3 URLs rotate — avoid next/image cache. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.coverUrl}
            alt=""
            className="h-full w-full object-cover"
          />
        </Link>
      ) : null}

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3 text-xs text-muted-foreground">
          <span className="font-medium uppercase tracking-[0.12em]">
            {category ?? 'Blog'}
          </span>
          <time dateTime={post.publishedAt}>
            {formatCardDate(post.publishedAt)}
          </time>
        </div>

        <h2 className="mt-3 text-balance text-xl font-semibold tracking-tight">
          <Link
            href={href}
            className="transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {post.title}
          </Link>
        </h2>

        <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-muted-foreground">
          {post.excerpt}
        </p>

        {post.authorName ? (
          <div className="mt-5 flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-muted text-xs font-semibold"
              aria-hidden
            >
              {authorInitials(post.authorName)}
            </span>
            <span className="text-sm font-medium">{post.authorName}</span>
          </div>
        ) : null}
      </div>
    </article>
  )
}
