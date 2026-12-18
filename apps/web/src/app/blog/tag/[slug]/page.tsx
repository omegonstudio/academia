import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { BlogPostCard } from '@/components/public/blog-post-card'
import {
  OfferHero,
  PublicOfferShell,
} from '@/components/public/offer-page'
import { listPublishedBlogPostsByTag } from '@/lib/public-blog'
import { site } from '@/lib/site'

type PageProps = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params
  return {
    title: `Blog · ${slug} — Academia`,
    description: `Artículos del blog etiquetados como ${slug}.`,
    alternates: { canonical: `${site.url}/blog/tag/${slug}` },
  }
}

export default async function BlogTagPage({ params }: PageProps) {
  const { slug } = await params
  const posts = await listPublishedBlogPostsByTag(slug)
  const tagName = posts[0]?.tags.find((t) => t.slug === slug)?.name ?? slug

  return (
    <PublicOfferShell activePath="/blog">
      <OfferHero
        eyebrow="Blog"
        title={tagName}
        lead={`Artículos etiquetados como “${tagName}”.`}
      />

      <section className="mx-auto max-w-6xl px-5 pb-16 lg:px-8">
        <Link
          href="/blog"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Volver al blog
        </Link>

        {posts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No hay artículos publicados con este tag.
          </p>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <li key={post.slug} className="h-full">
                <BlogPostCard post={post} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </PublicOfferShell>
  )
}
