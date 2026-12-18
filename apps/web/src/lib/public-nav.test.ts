import { describe, expect, it } from 'vitest'
import {
  publicCta,
  publicFooterLinks,
  publicNavLinks,
  publicNavLinksForAudience,
} from './public-nav'
import { publicRoutes } from './site'

describe('publicNavLinks', () => {
  it('covers the Spanish2Go offer destinations', () => {
    expect(publicNavLinks.map((link) => link.href)).toEqual([
      '/profesores-no-nativos',
      '/cursos',
      '/pildoras-educativas',
      '/blog',
      '/mentorias',
      '/mentorias',
      '/blabla2go',
    ])
    expect(publicCta.href).toBe('/asesoria')
  })

  it('keeps every nav path in the sitemap publicRoutes list', () => {
    const paths = new Set<string>(publicRoutes.map((route) => route.path))
    for (const link of publicNavLinks) {
      expect(paths.has(link.href)).toBe(true)
    }
    for (const link of publicFooterLinks) {
      expect(paths.has(link.href)).toBe(true)
    }
    expect(paths.has(publicCta.href)).toBe(true)
  })

  it('resolves audience-specific labels and próximamente', () => {
    const student = publicNavLinksForAudience('student')
    expect(student.some((l) => l.href === '/profesores-no-nativos')).toBe(false)
    expect(student.some((l) => l.label === 'Clases individuales')).toBe(true)
    expect(
      student.find((l) => l.href === '/blabla2go')?.comingSoon,
    ).toBe(true)

    const teacher = publicNavLinksForAudience('teacher')
    expect(teacher.some((l) => l.href === '/profesores-no-nativos')).toBe(true)
    expect(teacher.some((l) => l.label === 'Mentorías individuales')).toBe(
      true,
    )
    expect(
      teacher.find((l) => l.href === '/blabla2go')?.comingSoon,
    ).toBe(false)
  })
})
