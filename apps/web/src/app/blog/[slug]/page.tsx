import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { PublicOfferShell } from '@/components/public/offer-page'
import {
  getPublishedBlogPost,
  listPublishedBlogSlugs,
} from '@/lib/public-blog'
import { site } from '@/lib/site'

type PageProps = {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  const slugs = await listPublishedBlogSlugs()
  return slugs.map((slug) => ({ slug }))
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params
  const post = await getPublishedBlogPost(slug)
  if (!post) {
    return { title: 'Artículo no encontrado — Academia' }
  }
  return {
    title: `${post.title} — Blog`,
    description: post.excerpt,
    alternates: { canonical: `${site.url}/blog/${post.slug}` },
    openGraph: {
      title: `${post.title} — Blog`,
      description: post.excerpt,
      locale: site.locale,
      type: 'article',
      ...(post.coverUrl ? { images: [{ url: post.coverUrl }] } : {}),
    },
  }
}

function authorInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]!.charAt(0)}${parts[parts.length - 1]!.charAt(0)}`.toUpperCase()
}

/** Minimal markdown-ish rendering: paragraphs separated by blank lines. */
function renderBody(body: string) {
  return body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => (
      <p
        key={block.slice(0, 40)}
        className="text-sm leading-7 text-muted-foreground"
      >
        {block}
      </p>
    ))
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params
  const post = await getPublishedBlogPost(slug)
  if (!post) notFound()

  return (
    <PublicOfferShell activePath="/blog">
      <article className="mx-auto max-w-3xl px-5 pb-16 pt-10 lg:px-8 lg:pt-16">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Volver al blog
        </Link>

        {post.coverUrl ? (
          <div className="mt-8 overflow-hidden rounded-2xl border border-border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.coverUrl}
              alt=""
              className="aspect-[16/9] w-full object-cover"
            />
          </div>
        ) : null}

        <p className="mt-8 text-sm text-muted-foreground">
          {new Date(post.publishedAt).toLocaleDateString('es-AR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </p>
        <h1 className="mt-3 text-balance text-4xl font-semibold tracking-tight md:text-5xl">
          {post.title}
        </h1>
        {post.authorName ? (
          <div className="mt-4 flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-muted text-xs font-semibold"
              aria-hidden
            >
              {authorInitials(post.authorName)}
            </span>
            <span className="text-sm font-medium">{post.authorName}</span>
          </div>
        ) : null}
        {post.tags.length > 0 ? (
          <ul className="mt-4 flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <li key={tag.slug}>
                <Link
                  href={`/blog/tag/${tag.slug}`}
                  className="text-xs font-medium text-primary underline-offset-2 hover:underline"
                >
                  {tag.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="mt-6 text-lg leading-8 text-muted-foreground">
          {post.excerpt}
        </p>
        <div className="mt-10 space-y-4">{renderBody(post.bodyMarkdown)}</div>
      </article>
    </PublicOfferShell>
  )
}
