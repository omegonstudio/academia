import type { Metadata } from 'next'
import { BlogPostCard } from '@/components/public/blog-post-card'
import {
  OfferHero,
  PublicOfferShell,
} from '@/components/public/offer-page'
import { listPublishedBlogPosts } from '@/lib/public-blog'
import { site } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Blog — Academia',
  description:
    'Artículos y recursos para profes de español no nativos. Contenido publicado por Spanish2Go.',
  alternates: { canonical: `${site.url}/blog` },
  openGraph: {
    title: 'Blog — Academia',
    description: 'Artículos para profes de español no nativos.',
    locale: site.locale,
    type: 'website',
  },
}

export default async function BlogIndexPage() {
  const posts = await listPublishedBlogPosts()

  return (
    <PublicOfferShell activePath="/blog">
      <OfferHero
        eyebrow="Spanish2Go"
        title="Blog"
        lead="Artículos y recursos para profes de español no nativos."
      />

      <section className="mx-auto max-w-6xl px-5 pb-16 lg:px-8">
        {posts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Pronto habrá artículos publicados aquí.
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
