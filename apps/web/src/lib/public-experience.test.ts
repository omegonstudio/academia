import { afterEach, describe, expect, it } from 'vitest'
import {
  PUBLIC_EXPERIENCE_STORAGE_KEY,
  PUBLIC_UI_LOCALES,
  PUBLIC_WELCOME_MODAL_COPY,
  clearPublicExperience,
  heroCopyForAudience,
  homeSectionsForAudience,
  isAudienceVisible,
  parsePublicExperience,
  readPublicExperience,
  serializePublicExperience,
  welcomeModalCopyForLocale,
  writePublicExperience,
} from './public-experience'

class MemoryStorage implements Storage {
  private data = new Map<string, string>()

  get length() {
    return this.data.size
  }

  clear() {
    this.data.clear()
  }

  getItem(key: string) {
    return this.data.has(key) ? (this.data.get(key) ?? null) : null
  }

  key(index: number) {
    return Array.from(this.data.keys())[index] ?? null
  }

  removeItem(key: string) {
    this.data.delete(key)
  }

  setItem(key: string, value: string) {
    this.data.set(key, value)
  }
}

describe('public-experience', () => {
  afterEach(() => {
    clearPublicExperience()
  })

  it('serializes and parses a valid preference', () => {
    const raw = serializePublicExperience({
      audience: 'student',
      locale: 'fr',
    })
    expect(parsePublicExperience(raw)).toEqual({
      audience: 'student',
      locale: 'fr',
      version: 1,
    })
  })

  it('rejects invalid or incomplete payloads', () => {
    expect(parsePublicExperience(null)).toBeNull()
    expect(parsePublicExperience('{')).toBeNull()
    expect(parsePublicExperience('{"audience":"student"}')).toBeNull()
    expect(
      parsePublicExperience(
        JSON.stringify({ audience: 'admin', locale: 'en' }),
      ),
    ).toBeNull()
    expect(
      parsePublicExperience(
        JSON.stringify({ audience: 'teacher', locale: 'xx' }),
      ),
    ).toBeNull()
  })

  it('persists and clears via storage helpers', () => {
    const storage = new MemoryStorage()
    expect(readPublicExperience(storage)).toBeNull()

    writePublicExperience({ audience: 'teacher', locale: 'de' }, storage)
    expect(storage.getItem(PUBLIC_EXPERIENCE_STORAGE_KEY)).toContain('"de"')
    expect(readPublicExperience(storage)).toEqual({
      audience: 'teacher',
      locale: 'de',
      version: 1,
    })

    clearPublicExperience(storage)
    expect(readPublicExperience(storage)).toBeNull()
  })

  it('returns Spanish hero copy by audience with teacher fallback', () => {
    expect(heroCopyForAudience('teacher')).toEqual({
      eyebrow: 'TU ESPACIO DOCENTE',
      greeting: 'Hola, profe',
    })
    expect(heroCopyForAudience('student')).toEqual({
      eyebrow: 'TU ESPACIO DE APRENDIZAJE',
      greeting: 'Hola, estudiante',
    })
    expect(heroCopyForAudience(null)).toEqual(heroCopyForAudience('teacher'))
  })

  it('exposes welcome modal copy for every UI locale', () => {
    for (const locale of PUBLIC_UI_LOCALES) {
      const copy = welcomeModalCopyForLocale(locale)
      expect(copy.title.length).toBeGreaterThan(0)
      expect(copy.studentLabel.length).toBeGreaterThan(0)
      expect(copy.teacherLabel.length).toBeGreaterThan(0)
      expect(copy).toEqual(PUBLIC_WELCOME_MODAL_COPY[locale])
    }
    expect(welcomeModalCopyForLocale(null).title).toBe(
      PUBLIC_WELCOME_MODAL_COPY.es.title,
    )
    expect(PUBLIC_UI_LOCALES[0]).toBe('es')
  })

  it('matches audience scopes (MEJ-03c)', () => {
    expect(isAudienceVisible('student', 'teacher')).toBe(false)
    expect(isAudienceVisible('teacher', 'student')).toBe(false)
    expect(isAudienceVisible('teacher', 'teacher')).toBe(true)
    expect(isAudienceVisible('shared', null)).toBe(true)
  })

  it('hides formación docente for students; other gaps stay coming_soon', () => {
    const student = homeSectionsForAudience('student')
    expect(student.some((s) => s.id === 'formacion-docente')).toBe(false)
    expect(student.find((s) => s.id === 'uno-a-uno')?.title).toBe(
      'Clases individuales',
    )
    expect(student.find((s) => s.id === 'recursos-cortos')?.availability).toBe(
      'available',
    )
    expect(student.find((s) => s.id === 'club-debate')?.availability).toBe(
      'coming_soon',
    )

    const teacher = homeSectionsForAudience('teacher')
    expect(teacher.some((s) => s.id === 'formacion-docente')).toBe(true)
    expect(teacher.every((s) => s.availability === 'available')).toBe(true)
    expect(teacher.find((s) => s.id === 'uno-a-uno')?.title).toBe(
      'Mentorías individuales',
    )
  })
})
