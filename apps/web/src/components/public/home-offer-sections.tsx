'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { FeaturedCourses } from '@/components/public/featured-courses'
import { usePublicExperience } from '@/components/public/public-experience-provider'
import { homeSectionsForAudience } from '@/lib/public-experience'

/**
 * Audience-aware home offer blocks + featured courses (MEJ-03c).
 */
export function HomeOfferSections() {
  const { audience } = usePublicExperience()
  const sections = homeSectionsForAudience(audience)
  const featured = sections.find((s) => s.id === 'cursos-destacados')
  const offerBlocks = sections.filter((s) => s.id !== 'cursos-destacados')

  return (
    <>
      {offerBlocks.map((section, index) => {
        const comingSoon = section.availability === 'coming_soon'
        return (
          <section
            key={section.id}
            id={section.id}
            className={
              index % 2 === 0
                ? 'border-y border-border bg-surface py-16 lg:py-20'
                : 'py-16 lg:py-20'
            }
            aria-labelledby={`${section.id}-heading`}
          >
            <div className="mx-auto max-w-6xl px-5 lg:px-8">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-primary">
                  {section.eyebrow}
                </p>
                {comingSoon ? (
                  <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                    Próximamente
                  </span>
                ) : null}
              </div>
              <h2
                id={`${section.id}-heading`}
                className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight md:text-4xl"
              >
                {section.title}
              </h2>
              <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">
                {section.text}
              </p>
              {comingSoon ? (
                <p className="mt-7 text-sm font-medium text-muted-foreground">
                  Esta oferta aún no está disponible para tu perfil.
                </p>
              ) : (
                <Link
                  href={section.href}
                  className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-primary"
                >
                  Conocer más
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              )}
            </div>
          </section>
        )
      })}

      {featured?.availability === 'coming_soon' ? (
        <section
          id="cursos-destacados"
          className="border-y border-border bg-surface py-20 lg:py-24"
          aria-labelledby="featured-courses-heading"
        >
          <div className="mx-auto max-w-6xl px-5 lg:px-8">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-primary">
                {featured.eyebrow}
              </p>
              <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                Próximamente
              </span>
            </div>
            <h2
              id="featured-courses-heading"
              className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl"
            >
              {featured.title}
            </h2>
            <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">
              {featured.text}
            </p>
          </div>
        </section>
      ) : (
        <FeaturedCourses />
      )}
    </>
  )
}
