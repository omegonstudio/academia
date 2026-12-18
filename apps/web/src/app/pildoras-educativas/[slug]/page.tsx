import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { MarketingSubscribeForm } from '@/components/marketing/subscribe-form'
import {
  OfferCtaBand,
  PublicOfferShell,
} from '@/components/public/offer-page'
import {
  educationalPillItems,
  getEducationalPill,
} from '@/lib/spanish2go-public-content'
import { site } from '@/lib/site'

type PageProps = {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return educationalPillItems.map((item) => ({ slug: item.slug }))
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params
  const item = getEducationalPill(slug)
  if (!item) {
    return { title: 'Recurso no encontrado — Academia' }
  }
  return {
    title: `${item.title} — Academia`,
    description: item.text,
    alternates: { canonical: `${site.url}${item.href}` },
    openGraph: {
      title: `${item.title} — Academia`,
      description: item.text,
      locale: site.locale,
      type: 'website',
    },
  }
}

export default async function EducationalPillDetailPage({ params }: PageProps) {
  const { slug } = await params
  const item = getEducationalPill(slug)
  if (!item) notFound()

  return (
    <PublicOfferShell activePath="/pildoras-educativas">
      <article className="mx-auto max-w-3xl px-5 pb-12 pt-10 lg:px-8 lg:pt-16">
        <Link
          href="/pildoras-educativas"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Volver a píldoras educativas
        </Link>

        <p className="mt-8 text-sm font-semibold text-primary">
          {item.hubEyebrow}
        </p>
        <h1 className="mt-3 text-balance text-4xl font-semibold tracking-tight md:text-5xl">
          {item.title}
        </h1>
        <p className="mt-5 text-lg leading-8 text-muted-foreground">
          {item.text}
        </p>

        {item.questions.length > 0 ? (
          <section className="mt-12" aria-labelledby="pill-questions">
            <h2
              id="pill-questions"
              className="text-xl font-semibold tracking-tight"
            >
              Preguntas que suelen resonar
            </h2>
            <ul className="mt-5 space-y-3">
              {item.questions.map((question) => (
                <li
                  key={question}
                  className="rounded-xl border border-border bg-surface px-4 py-3 text-sm leading-6 text-muted-foreground"
                >
                  {question}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {item.body.length > 0 ? (
          <section className="mt-12 space-y-4" aria-labelledby="pill-body">
            <h2 id="pill-body" className="text-xl font-semibold tracking-tight">
              Sobre este recurso
            </h2>
            {item.body.map((paragraph) => (
              <p
                key={paragraph}
                className="text-sm leading-7 text-muted-foreground"
              >
                {paragraph}
              </p>
            ))}
          </section>
        ) : null}

        {item.includes.length > 0 ? (
          <section className="mt-12" aria-labelledby="pill-includes">
            <h2
              id="pill-includes"
              className="text-xl font-semibold tracking-tight"
            >
              Qué incluye
            </h2>
            <ul className="mt-5 list-disc space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
              {item.includes.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {item.aboutSara && item.aboutSara.length > 0 ? (
          <section className="mt-12" aria-labelledby="pill-sara">
            <h2 id="pill-sara" className="text-xl font-semibold tracking-tight">
              Mensaje de Sara
            </h2>
            <div className="mt-5 space-y-3">
              {item.aboutSara.map((line) => (
                <p
                  key={line}
                  className="text-sm leading-7 text-muted-foreground"
                >
                  {line}
                </p>
              ))}
            </div>
          </section>
        ) : null}

        {item.closing ? (
          <p className="mt-10 text-base font-medium leading-7 text-foreground">
            {item.closing}
          </p>
        ) : null}

        <div className="mt-12 flex flex-col gap-3 sm:flex-row sm:items-center">
          <a
            href="#suscribirse"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-sm font-medium text-accent-foreground shadow-sm transition hover:bg-accent-hover"
          >
            {item.ctaActionLabel}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
          <Link
            href="/pildoras-educativas"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 py-3.5 text-sm font-medium transition hover:bg-surface-muted"
          >
            Ver todos los recursos
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <div id="suscribirse" className="mt-14 scroll-mt-24">
          <MarketingSubscribeForm
            tagSlug={item.tagSlug}
            heading={item.ctaActionLabel}
            lead="Dejanos tu correo para recibir este recurso y unirte a la comunidad Spanish2Go."
            submitLabel={item.ctaActionLabel}
            idPrefix={`pill-${item.slug}`}
          />
        </div>
      </article>

      <OfferCtaBand
        title="¿Querés orientación personalizada?"
        text="Pedí la asesoría gratuita de 30 minutos. Sin simular reservas: te contactamos por correo."
      />
    </PublicOfferShell>
  )
}
