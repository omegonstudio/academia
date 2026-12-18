import type { Metadata } from 'next'
import { EducationalPillsGrid } from '@/components/public/educational-pills-grid'
import {
  OfferCtaBand,
  OfferHero,
  PublicOfferShell,
} from '@/components/public/offer-page'
import { educationalPills } from '@/lib/spanish2go-public-content'
import { site } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Píldoras educativas — Academia',
  description:
    'Recursos cortos y ebooks gratuitos para estudiantes y profes de español: newsletter, material descargable y comunidad.',
  alternates: { canonical: `${site.url}/pildoras-educativas` },
  openGraph: {
    title: 'Píldoras educativas — Academia',
    description:
      'Recursos gratuitos para estudiantes y profesores de español.',
    locale: site.locale,
    type: 'website',
  },
}

export default function EducationalPillsPage() {
  return (
    <PublicOfferShell activePath="/pildoras-educativas">
      <OfferHero
        eyebrow="Recursos cortos"
        title={educationalPills.title}
        lead={educationalPills.hubLead}
      />

      <section className="mx-auto max-w-6xl px-5 pb-16 lg:px-8">
        <EducationalPillsGrid />
      </section>

      <OfferCtaBand />
    </PublicOfferShell>
  )
}
