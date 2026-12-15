import type { PublicBlabla2goOffer } from '@academia/shared'
import { blabla2go as staticFallback } from '@/lib/spanish2go-public-content'

function apiInternalUrl(): string {
  return process.env['API_INTERNAL_URL'] ?? 'http://localhost:4000'
}

/**
 * View model shared by the public landing. Prefer the admin-editable API
 * singleton; fall back to the static scrape defaults if the API is down.
 */
export type Blabla2goLandingContent = {
  editionLabel: string
  title: string
  lead: string
  audienceQuestions: readonly string[]
  testimonials: readonly string[]
  tagline: string
  whatItIs: readonly string[]
  howItWorks: readonly string[]
  price: { label: string; amount: string; note: string }
  commitments: readonly string[]
  ifYouMissLive: readonly string[]
  aboutSara: readonly string[]
  closing: string
  enrollUrl: string
  enrollLabel: string
  sourceUrl: string | null
  notAssumed: readonly string[]
  commercialNote: string
  pending: readonly string[]
  scheduleSummary: string
  firstSessionDate: string | null
  firstSessionTime: string | null
  timezoneLabel: string
  durationLabel: string
  fromApi: boolean
}

function formatPrice(amountMinor: string, currency: string): string {
  const major = Number(amountMinor) / 100
  if (!Number.isFinite(major)) return amountMinor
  try {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(major)
  } catch {
    return `${major} ${currency}`
  }
}

export function offerToLanding(offer: PublicBlabla2goOffer): Blabla2goLandingContent {
  return {
    editionLabel: offer.editionLabel,
    title: offer.title,
    lead: offer.lead,
    audienceQuestions: offer.audienceQuestions,
    testimonials: offer.testimonials,
    tagline: offer.tagline,
    whatItIs: offer.whatItIs,
    howItWorks: offer.howItWorks,
    price: {
      label: offer.priceLabel,
      amount: formatPrice(offer.priceAmountMinor, offer.currency),
      note: offer.priceNote,
    },
    commitments: offer.commitments,
    ifYouMissLive: offer.ifYouMissLive,
    aboutSara: offer.aboutSara,
    closing: offer.closing,
    enrollUrl: offer.enrollUrl,
    enrollLabel: offer.enrollLabel,
    sourceUrl: offer.sourceUrl,
    notAssumed: offer.notAssumed,
    commercialNote: offer.commercialNote,
    pending: offer.pending,
    scheduleSummary: offer.scheduleSummary,
    firstSessionDate: offer.firstSessionDate,
    firstSessionTime: offer.firstSessionTime,
    timezoneLabel: offer.timezoneLabel,
    durationLabel: offer.durationLabel,
    fromApi: true,
  }
}

export function staticBlabla2goLanding(): Blabla2goLandingContent {
  return {
    editionLabel: staticFallback.eyebrow,
    title: staticFallback.title,
    lead: staticFallback.lead,
    audienceQuestions: staticFallback.audienceQuestions,
    testimonials: staticFallback.testimonials,
    tagline: staticFallback.tagline,
    whatItIs: staticFallback.whatItIs,
    howItWorks: staticFallback.howItWorks,
    price: staticFallback.price,
    commitments: staticFallback.commitments,
    ifYouMissLive: staticFallback.ifYouMissLive,
    aboutSara: staticFallback.aboutSara,
    closing: staticFallback.closing,
    enrollUrl: staticFallback.enrollUrl,
    enrollLabel: staticFallback.enrollLabel,
    sourceUrl: staticFallback.sourceUrl,
    notAssumed: staticFallback.notAssumed,
    commercialNote: staticFallback.commercialNote,
    pending: staticFallback.pending,
    scheduleSummary: 'Último miércoles de cada mes',
    firstSessionDate: '2026-03-25',
    firstSessionTime: '20:30',
    timezoneLabel: 'hora española',
    durationLabel: '3 meses',
    fromApi: false,
  }
}

/** Server-side fetch for the public landing (SSR). */
export async function loadBlabla2goLanding(): Promise<Blabla2goLandingContent> {
  try {
    const base = apiInternalUrl().replace(/\/$/, '')
    const response = await fetch(`${base}/public/blabla2go`, {
      next: { revalidate: 30 },
    })
    if (!response.ok) return staticBlabla2goLanding()
    const json: unknown = await response.json()
    const offer = (json as { offer?: PublicBlabla2goOffer }).offer
    if (!offer?.title || !offer.priceAmountMinor) return staticBlabla2goLanding()
    return offerToLanding(offer)
  } catch {
    return staticBlabla2goLanding()
  }
}
