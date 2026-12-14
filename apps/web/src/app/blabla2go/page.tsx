import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Link from 'next/link'
import {
  OfferCtaBand,
  OfferHero,
  PendingBlock,
  PublicOfferShell,
} from '@/components/public/offer-page'
import { blabla2go } from '@/lib/spanish2go-public-content'
import { site } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Blabla2Go — 6ª edición marzo 2026',
  description:
    'Blabla2Go: club mensual de 2 horas para profes de español no nativos. WhatsApp privado, material incluido, 62 € por 3 meses. Primera sesión 25 de marzo 2026.',
  alternates: { canonical: `${site.url}/blabla2go` },
  openGraph: {
    title: 'Blabla2Go — 6ª edición marzo 2026',
    description:
      'Espacio privado para profes no nativos: hablar por los codos una vez al mes, comunidad WhatsApp y 10% en formaciones.',
    locale: site.locale,
    type: 'website',
    url: `${site.url}/blabla2go`,
  },
}

function Section({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="mx-auto max-w-6xl px-5 py-10 lg:px-8">
      <h2 className="text-xl font-semibold tracking-tight md:text-2xl">
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  )
}

export default function Blabla2GoPage() {
  return (
    <PublicOfferShell activePath="/blabla2go">
      <OfferHero
        eyebrow={blabla2go.eyebrow}
        title={blabla2go.title}
        lead={blabla2go.lead}
      />

      <div className="mx-auto flex max-w-6xl flex-wrap gap-3 px-5 pb-4 lg:px-8">
        <a
          href={blabla2go.enrollUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex rounded-xl bg-accent px-5 py-3 text-sm font-medium text-accent-foreground transition hover:opacity-90"
        >
          {blabla2go.enrollLabel}
        </a>
        <Link
          href="/asesoria"
          className="inline-flex rounded-xl border border-border bg-surface px-5 py-3 text-sm font-medium text-foreground transition hover:bg-surface-muted"
        >
          Prefiero una asesoría gratis primero
        </Link>
      </div>

      <Section title="¿Es para vos?">
        <ul className="list-disc space-y-3 pl-5 text-sm leading-7 text-muted-foreground md:text-base">
          {blabla2go.audienceQuestions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-6 max-w-3xl text-sm leading-7 text-muted-foreground md:text-base">
          {blabla2go.tagline}
        </p>
      </Section>

      <Section title="Lo que dicen quienes se formaron con Sara">
        <ul className="grid gap-4 sm:grid-cols-2">
          {blabla2go.testimonials.map((quote) => (
            <li
              key={quote}
              className="rounded-2xl border border-border bg-surface px-5 py-4 text-sm leading-7 text-muted-foreground"
            >
              <p>
                <span className="sr-only">Cita: </span>
                {quote}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Qué es Blabla2Go">
        <ul className="list-disc space-y-3 pl-5 text-sm leading-7 text-muted-foreground md:text-base">
          {blabla2go.whatItIs.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Section>

      <Section title="Cómo funciona">
        <ul className="list-disc space-y-3 pl-5 text-sm leading-7 text-muted-foreground md:text-base">
          {blabla2go.howItWorks.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Section>

      <section className="mx-auto grid max-w-6xl gap-8 px-5 py-10 lg:grid-cols-2 lg:px-8">
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-xl font-semibold tracking-tight">
            {blabla2go.price.label}
          </h2>
          <p className="mt-4 text-4xl font-semibold tracking-tight text-foreground">
            {blabla2go.price.amount}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {blabla2go.price.note}
          </p>
          <h3 className="mt-8 text-sm font-semibold text-foreground">
            Compromiso con vos
          </h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
            {blabla2go.commitments.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <a
            href={blabla2go.enrollUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex rounded-xl bg-accent px-5 py-3 text-sm font-medium text-accent-foreground transition hover:opacity-90"
          >
            {blabla2go.enrollLabel}
          </a>
        </div>
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Si no podés al directo
          </h2>
          <ul className="mt-5 list-disc space-y-3 pl-5 text-sm leading-7 text-muted-foreground md:text-base">
            {blabla2go.ifYouMissLive.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <h2 className="mt-10 text-xl font-semibold tracking-tight">
            Qué no es
          </h2>
          <ul className="mt-5 list-disc space-y-3 pl-5 text-sm leading-7 text-muted-foreground md:text-base">
            {blabla2go.notAssumed.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <Section title="Quién hay detrás">
        <ul className="list-disc space-y-3 pl-5 text-sm leading-7 text-muted-foreground md:text-base">
          {blabla2go.aboutSara.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-6 max-w-3xl text-base font-medium leading-7 text-foreground">
          {blabla2go.closing}
        </p>
        <p className="mt-4 text-sm text-muted-foreground">
          {blabla2go.commercialNote}{' '}
          <a
            href={blabla2go.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-foreground"
          >
            Ver fuente original
          </a>
          .
        </p>
      </Section>

      <PendingBlock items={blabla2go.pending} />
      <OfferCtaBand
        title="¿Te interesa Blabla2Go?"
        text="Podés inscribirte con el enlace de pago de la edición vigente, o pedir primero la asesoría gratuita de 30 minutos si querés orientarte."
      />
    </PublicOfferShell>
  )
}
