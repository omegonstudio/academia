import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Link from 'next/link'
import {
  OfferCtaBand,
  OfferHero,
  PendingBlock,
  PublicOfferShell,
} from '@/components/public/offer-page'
import { loadBlabla2goLanding } from '@/lib/blabla2go-offer'
import { site } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Blabla2Go — club para profes no nativos',
  description:
    'Blabla2Go: club mensual de 2 horas para profes de español no nativos. WhatsApp privado, material incluido y ediciones de 3 meses.',
  alternates: { canonical: `${site.url}/blabla2go` },
  openGraph: {
    title: 'Blabla2Go — club para profes no nativos',
    description:
      'Espacio privado para profes no nativos: hablar por los codos una vez al mes, comunidad WhatsApp y descuento en formaciones.',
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

export default async function Blabla2GoPage() {
  const content = await loadBlabla2goLanding()
  const sessionBits = [
    content.scheduleSummary,
    content.firstSessionDate
      ? `Primera sesión: ${content.firstSessionDate}${
          content.firstSessionTime
            ? ` a las ${content.firstSessionTime}`
            : ''
        }${content.timezoneLabel ? ` (${content.timezoneLabel})` : ''}`
      : null,
    content.durationLabel ? `Duración: ${content.durationLabel}` : null,
  ].filter(Boolean)

  return (
    <PublicOfferShell activePath="/blabla2go">
      <OfferHero
        eyebrow={content.editionLabel}
        title={content.title}
        lead={content.lead}
      />

      <div className="mx-auto flex max-w-6xl flex-wrap gap-3 px-5 pb-4 lg:px-8">
        <a
          href={content.enrollUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex rounded-xl bg-accent px-5 py-3 text-sm font-medium text-accent-foreground transition hover:opacity-90"
        >
          {content.enrollLabel}
        </a>
        <Link
          href="/asesoria"
          className="inline-flex rounded-xl border border-border bg-surface px-5 py-3 text-sm font-medium text-foreground transition hover:bg-surface-muted"
        >
          Prefiero una asesoría gratis primero
        </Link>
      </div>

      {sessionBits.length > 0 ? (
        <div className="mx-auto max-w-6xl px-5 pb-2 lg:px-8">
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {sessionBits.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <Section title="¿Es para vos?">
        <ul className="list-disc space-y-3 pl-5 text-sm leading-7 text-muted-foreground md:text-base">
          {content.audienceQuestions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-6 max-w-3xl text-sm leading-7 text-muted-foreground md:text-base">
          {content.tagline}
        </p>
      </Section>

      <Section title="Lo que dicen quienes se formaron con Sara">
        <ul className="grid gap-4 sm:grid-cols-2">
          {content.testimonials.map((quote) => (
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
          {content.whatItIs.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Section>

      <Section title="Cómo funciona">
        <ul className="list-disc space-y-3 pl-5 text-sm leading-7 text-muted-foreground md:text-base">
          {content.howItWorks.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Section>

      <section className="mx-auto grid max-w-6xl gap-8 px-5 py-10 lg:grid-cols-2 lg:px-8">
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-xl font-semibold tracking-tight">
            {content.price.label}
          </h2>
          <p className="mt-4 text-4xl font-semibold tracking-tight text-foreground">
            {content.price.amount}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {content.price.note}
          </p>
          <h3 className="mt-8 text-sm font-semibold text-foreground">
            Compromiso con vos
          </h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
            {content.commitments.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <a
            href={content.enrollUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex rounded-xl bg-accent px-5 py-3 text-sm font-medium text-accent-foreground transition hover:opacity-90"
          >
            {content.enrollLabel}
          </a>
        </div>
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Si no podés al directo
          </h2>
          <ul className="mt-5 list-disc space-y-3 pl-5 text-sm leading-7 text-muted-foreground md:text-base">
            {content.ifYouMissLive.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <h2 className="mt-10 text-xl font-semibold tracking-tight">
            Qué no es
          </h2>
          <ul className="mt-5 list-disc space-y-3 pl-5 text-sm leading-7 text-muted-foreground md:text-base">
            {content.notAssumed.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <Section title="Quién hay detrás">
        <ul className="list-disc space-y-3 pl-5 text-sm leading-7 text-muted-foreground md:text-base">
          {content.aboutSara.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-6 max-w-3xl text-base font-medium leading-7 text-foreground">
          {content.closing}
        </p>
        <p className="mt-4 text-sm text-muted-foreground">
          {content.commercialNote}
          {content.sourceUrl ? (
            <>
              {' '}
              <a
                href={content.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-foreground"
              >
                Ver fuente original
              </a>
              .
            </>
          ) : null}
        </p>
      </Section>

      <PendingBlock items={[...content.pending]} />
      <OfferCtaBand
        title="¿Te interesa Blabla2Go?"
        text="Podés inscribirte con el enlace de pago de la edición vigente, o pedir primero la asesoría gratuita de 30 minutos si querés orientarte."
      />
    </PublicOfferShell>
  )
}
