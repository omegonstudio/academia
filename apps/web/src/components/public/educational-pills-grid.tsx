'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { usePublicExperience } from '@/components/public/public-experience-provider'
import { educationalPillsForAudience } from '@/lib/spanish2go-public-content'

export function EducationalPillsGrid() {
  const { audience } = usePublicExperience()
  const items = educationalPillsForAudience(audience)

  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Todavía no hay píldoras para tu perfil. Suscribite desde una ficha
        cuando estén disponibles.
      </p>
    )
  }

  return (
    <ul className="grid gap-5 md:grid-cols-3">
      {items.map((item) => (
        <li key={item.slug} className="h-full">
          <Link
            href={item.href}
            className="group flex h-full flex-col rounded-2xl border border-border bg-surface p-6 transition hover:-translate-y-0.5 hover:border-primary hover:bg-primary/5 hover:shadow-[0_12px_32px_-12px_color-mix(in_oklab,var(--primary)_45%,transparent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-primary">
              {item.hubEyebrow}
            </p>
            <h2 className="mt-3 text-lg font-semibold tracking-tight">
              {item.title}
            </h2>
            <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">
              {item.text}
            </p>
            <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary">
              {item.ctaLabel}
              <ArrowRight
                className="h-4 w-4 transition group-hover:translate-x-0.5"
                aria-hidden
              />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
