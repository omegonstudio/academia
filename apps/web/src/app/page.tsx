import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import { HomeHeroPanel } from '@/components/public/home-hero-panel'
import { HomeOfferSections } from '@/components/public/home-offer-sections'
import { PublicExperienceProvider } from '@/components/public/public-experience-provider'
import { PublicSiteFooter } from '@/components/public/site-footer'
import { PublicSiteHeader } from '@/components/public/site-header'
import { publicCta } from '@/lib/public-nav'
import { site } from '@/lib/site'
import { freeAdvisory, homeValueProp } from '@/lib/spanish2go-public-content'

export const metadata: Metadata = {
  title: site.name,
  description:
    'Formación y comunidad para profes de español no nativos: cursos online, recursos, mentorías, Blabla2Go y asesoría gratuita.',
  openGraph: {
    title: site.name,
    description:
      'Formación y comunidad para profes de español no nativos: cursos online, recursos, mentorías y Blabla2Go.',
    locale: site.locale,
    type: 'website',
  },
}

export default function Page() {
  return (
    <PublicExperienceProvider showWelcomeModal>
      <main className="min-h-screen bg-background text-foreground">
        <div className="relative overflow-hidden">
          <div className="pointer-events-none absolute -left-32 top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
          <div className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-accent/10 blur-3xl" />
          <PublicSiteHeader activePath="/" />

          <section
            id="inicio"
            className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:px-8 lg:pb-32 lg:pt-24"
            aria-labelledby="home-hero-heading"
          >
            <div className="max-w-xl">
              <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-accent"
                  aria-hidden
                />
                {homeValueProp.eyebrow}
              </p>
              <h1
                id="home-hero-heading"
                className="text-balance text-5xl font-semibold leading-[1.04] tracking-[-0.04em] md:text-7xl"
              >
                Español para llevar,{' '}
                <span className="text-primary">hasta donde estés.</span>
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-8 text-muted-foreground">
                {homeValueProp.lead}
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={publicCta.href}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-sm font-medium text-accent-foreground shadow-sm transition hover:bg-accent-hover"
                >
                  {publicCta.label}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  href="/cursos"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 py-3.5 text-sm font-medium transition hover:bg-surface-muted"
                >
                  Ver cursos online
                </Link>
              </div>
            </div>

            <HomeHeroPanel />
          </section>
        </div>

        <HomeOfferSections />

        <section
          id="asesoria"
          className="bg-primary py-16 text-primary-foreground lg:py-20"
          aria-labelledby="asesoria-home-heading"
        >
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-5 sm:flex-row sm:items-center lg:px-8">
            <div>
              <p className="text-sm font-medium text-primary-foreground/70">
                {freeAdvisory.title}
              </p>
              <h2
                id="asesoria-home-heading"
                className="mt-2 max-w-xl text-3xl font-semibold tracking-tight md:text-4xl"
              >
                Empezá con una sesión de 30 minutos
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-6 text-primary-foreground/80">
                {freeAdvisory.lead}
              </p>
            </div>
            <Link
              href={publicCta.href}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-surface px-5 py-3.5 text-sm font-medium text-foreground transition hover:bg-surface-muted"
            >
              {publicCta.label}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </section>

        <PublicSiteFooter />
      </main>
    </PublicExperienceProvider>
  )
}
