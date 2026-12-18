import { describe, expect, it } from 'vitest'
import {
  educationalPillItems,
  educationalPills,
  educationalPillsForAudience,
  getEducationalPill,
} from './spanish2go-public-content'
import { publicRoutes } from './site'

describe('educational pills', () => {
  it('exposes teacher and student resources with internal hrefs', () => {
    expect(educationalPillItems.map((item) => item.slug)).toEqual([
      'sindrome-del-impostor',
      'ensena-a-debatir',
      'hablar-por-los-codos',
      'primeros-pasos-en-espanol',
      'escuchar-sin-miedo',
    ])
    for (const item of educationalPillItems) {
      expect(item.href).toBe(`/pildoras-educativas/${item.slug}`)
      expect(item.ctaHref).toBe(
        `/pildoras-educativas/${item.slug}#suscribirse`,
      )
      expect(item.includes.length).toBeGreaterThan(0)
      expect(item.tagSlug.length).toBeGreaterThan(0)
    }
  })

  it('filters by audience', () => {
    expect(educationalPillsForAudience('teacher')).toHaveLength(3)
    expect(educationalPillsForAudience('student')).toHaveLength(2)
  })

  it('wires CTAs to the internal subscribe anchor (not Mailchimp)', () => {
    expect(getEducationalPill('sindrome-del-impostor')?.ctaHref).toBe(
      '/pildoras-educativas/sindrome-del-impostor#suscribirse',
    )
    expect(getEducationalPill('ensena-a-debatir')?.ctaHref).toBe(
      '/pildoras-educativas/ensena-a-debatir#suscribirse',
    )
  })

  it('keeps public copy free of external-source disclaimers', () => {
    const surface = [
      educationalPills.hubLead,
      educationalPills.namingNote,
      ...educationalPillItems.flatMap((item) => [
        item.text,
        ...item.includes,
        ...item.body,
      ]),
    ].join(' ')
    expect(surface).not.toMatch(/externo/i)
    expect(surface).not.toMatch(/fuente original/i)
    expect(surface).not.toMatch(/Mailchimp/i)
    expect(surface).not.toMatch(/spanish2go\.online/i)
    expect(educationalPills.pending).toEqual([])
  })

  it('lists detail routes in the public sitemap set', () => {
    const paths = new Set(publicRoutes.map((route) => route.path))
    for (const item of educationalPillItems) {
      expect(paths.has(item.href)).toBe(true)
    }
  })
})
