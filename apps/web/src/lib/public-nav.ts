/**
 * Public marketing navigation for Academia / Spanish2Go offer.
 * Paths are crawlable SEO routes (see `lib/site.ts` → `publicRoutes`).
 */

import type { PublicAudience } from '@/lib/public-experience'

export type PublicNavLink = {
  href: string
  label: string
  /** When set, link is shown only for that audience (others see «Próximamente» or omit). */
  audience?: PublicAudience | 'shared'
  comingSoonFor?: PublicAudience
}

export const publicNavLinks: readonly PublicNavLink[] = [
  {
    href: '/profesores-no-nativos',
    label: 'Profesores no nativos',
    audience: 'teacher',
  },
  { href: '/cursos', label: 'Cursos online', audience: 'shared' },
  {
    href: '/pildoras-educativas',
    label: 'Píldoras educativas',
    audience: 'shared',
  },
  { href: '/blog', label: 'Blog', audience: 'shared' },
  {
    href: '/mentorias',
    label: 'Mentorías individuales',
    audience: 'teacher',
  },
  {
    href: '/mentorias',
    label: 'Clases individuales',
    audience: 'student',
  },
  {
    href: '/blabla2go',
    label: 'Blabla2Go',
    comingSoonFor: 'student',
  },
] as const

/** Nav items resolved for the anonymous audience preference. */
export function publicNavLinksForAudience(
  audience: PublicAudience | null | undefined,
): Array<PublicNavLink & { comingSoon: boolean }> {
  const effective = audience ?? 'teacher'
  return publicNavLinks
    .filter((link) => {
      if (!link.audience || link.audience === 'shared') return true
      return link.audience === effective
    })
    .map((link) => ({
      ...link,
      comingSoon: link.comingSoonFor === effective,
    }))
}

/** Unique crawlable footer links (SEO); not filtered by audience. */
export const publicFooterLinks: readonly { href: string; label: string }[] = [
  { href: '/profesores-no-nativos', label: 'Profesores no nativos' },
  { href: '/cursos', label: 'Cursos online' },
  { href: '/pildoras-educativas', label: 'Píldoras educativas' },
  { href: '/blog', label: 'Blog' },
  { href: '/mentorias', label: 'Mentorías / clases 1:1' },
  { href: '/blabla2go', label: 'Blabla2Go' },
  { href: '/registro', label: 'Solicitud de inscripción' },
] as const

export const publicCta = {
  href: '/asesoria',
  label: 'Agendá una asesoría gratis',
} as const
