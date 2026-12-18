/**
 * Anonymous visitor experience preference for the Spanish2Go public landing.
 * Client-only (localStorage). Not an auth role / permission.
 */

export const PUBLIC_EXPERIENCE_STORAGE_KEY = 'spanish2go-public-experience'
export const PUBLIC_EXPERIENCE_VERSION = 1 as const

export const PUBLIC_AUDIENCES = ['student', 'teacher'] as const
export type PublicAudience = (typeof PUBLIC_AUDIENCES)[number]

export const PUBLIC_UI_LOCALES = [
  'es',
  'en',
  'zh',
  'fr',
  'it',
  'de',
  'pt',
  'ar',
] as const
export type PublicUiLocale = (typeof PUBLIC_UI_LOCALES)[number]

/** Future section tagging — not used to hide UI in MEJ-03a. */
export const PUBLIC_CONTENT_SCOPES = ['student', 'teacher', 'shared'] as const
export type PublicContentScope = (typeof PUBLIC_CONTENT_SCOPES)[number]

export interface PublicExperiencePreference {
  audience: PublicAudience
  locale: PublicUiLocale
  version: typeof PUBLIC_EXPERIENCE_VERSION
}

export interface PublicLocaleOption {
  locale: PublicUiLocale
  flag: string
  name: string
}

export const PUBLIC_LOCALE_OPTIONS: readonly PublicLocaleOption[] = [
  { locale: 'es', flag: '🇪🇸', name: 'Español' },
  { locale: 'en', flag: '🇬🇧', name: 'English' },
  { locale: 'zh', flag: '🇨🇳', name: '中文' },
  { locale: 'fr', flag: '🇫🇷', name: 'Français' },
  { locale: 'it', flag: '🇮🇹', name: 'Italiano' },
  { locale: 'de', flag: '🇩🇪', name: 'Deutsch' },
  { locale: 'pt', flag: '🇵🇹', name: 'Português' },
  { locale: 'ar', flag: '🇸🇦', name: 'العربية' },
] as const

export const DEFAULT_PUBLIC_UI_LOCALE: PublicUiLocale = 'es'
export const DEFAULT_PUBLIC_AUDIENCE: PublicAudience = 'teacher'

export interface PublicHeroCopy {
  eyebrow: string
  greeting: string
}

export const PUBLIC_HERO_COPY: Record<PublicAudience, PublicHeroCopy> = {
  teacher: {
    eyebrow: 'TU ESPACIO DOCENTE',
    greeting: 'Hola, profe',
  },
  student: {
    eyebrow: 'TU ESPACIO DE APRENDIZAJE',
    greeting: 'Hola, estudiante',
  },
}

export interface PublicWelcomeModalCopy {
  title: string
  studentLabel: string
  teacherLabel: string
  languageGroupLabel: string
}

export const PUBLIC_WELCOME_MODAL_COPY: Record<
  PublicUiLocale,
  PublicWelcomeModalCopy
> = {
  es: {
    title: '¿Cómo quieres aprender con Spanish2Go?',
    studentLabel: '¿Eres estudiante?',
    teacherLabel: '¿Eres profesor?',
    languageGroupLabel: 'Elegí tu idioma',
  },
  en: {
    title: 'How do you want to learn with Spanish2Go?',
    studentLabel: 'Are you a student?',
    teacherLabel: 'Are you a teacher?',
    languageGroupLabel: 'Choose your language',
  },
  zh: {
    title: '你想如何与 Spanish2Go 一起学习？',
    studentLabel: '你是学生吗？',
    teacherLabel: '你是老师吗？',
    languageGroupLabel: '选择语言',
  },
  fr: {
    title: 'Comment voulez-vous apprendre avec Spanish2Go\u00a0?',
    studentLabel: 'Vous êtes étudiant\u00a0?',
    teacherLabel: 'Vous êtes professeur\u00a0?',
    languageGroupLabel: 'Choisissez votre langue',
  },
  it: {
    title: 'Come vuoi imparare con Spanish2Go?',
    studentLabel: 'Sei uno studente?',
    teacherLabel: 'Sei un insegnante?',
    languageGroupLabel: 'Scegli la lingua',
  },
  de: {
    title: 'Wie möchtest du mit Spanish2Go lernen?',
    studentLabel: 'Bist du Schüler/in?',
    teacherLabel: 'Bist du Lehrer/in?',
    languageGroupLabel: 'Sprache wählen',
  },
  pt: {
    title: 'Como você quer aprender com o Spanish2Go?',
    studentLabel: 'Você é estudante?',
    teacherLabel: 'Você é professor?',
    languageGroupLabel: 'Escolha o idioma',
  },
  ar: {
    title: 'كيف تريد أن تتعلم مع Spanish2Go؟',
    studentLabel: 'هل أنت طالب؟',
    teacherLabel: 'هل أنت مدرّس؟',
    languageGroupLabel: 'اختر اللغة',
  },
}

export function isPublicAudience(value: unknown): value is PublicAudience {
  return (
    typeof value === 'string' &&
    (PUBLIC_AUDIENCES as readonly string[]).includes(value)
  )
}

export function isPublicUiLocale(value: unknown): value is PublicUiLocale {
  return (
    typeof value === 'string' &&
    (PUBLIC_UI_LOCALES as readonly string[]).includes(value)
  )
}

export function parsePublicExperience(
  raw: string | null | undefined,
): PublicExperiencePreference | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    const record = parsed as Record<string, unknown>
    if (!isPublicAudience(record.audience)) return null
    if (!isPublicUiLocale(record.locale)) return null
    return {
      audience: record.audience,
      locale: record.locale,
      version: PUBLIC_EXPERIENCE_VERSION,
    }
  } catch {
    return null
  }
}

export function serializePublicExperience(
  preference: Pick<PublicExperiencePreference, 'audience' | 'locale'>,
): string {
  const value: PublicExperiencePreference = {
    audience: preference.audience,
    locale: preference.locale,
    version: PUBLIC_EXPERIENCE_VERSION,
  }
  return JSON.stringify(value)
}

export function readPublicExperience(
  storage: Pick<Storage, 'getItem'> | null | undefined = typeof window !==
  'undefined'
    ? window.localStorage
    : null,
): PublicExperiencePreference | null {
  if (!storage) return null
  try {
    return parsePublicExperience(storage.getItem(PUBLIC_EXPERIENCE_STORAGE_KEY))
  } catch {
    return null
  }
}

export function writePublicExperience(
  preference: Pick<PublicExperiencePreference, 'audience' | 'locale'>,
  storage: Pick<Storage, 'setItem'> | null | undefined = typeof window !==
  'undefined'
    ? window.localStorage
    : null,
): void {
  if (!storage) return
  storage.setItem(
    PUBLIC_EXPERIENCE_STORAGE_KEY,
    serializePublicExperience(preference),
  )
}

export function clearPublicExperience(
  storage: Pick<Storage, 'removeItem'> | null | undefined = typeof window !==
  'undefined'
    ? window.localStorage
    : null,
): void {
  if (!storage) return
  storage.removeItem(PUBLIC_EXPERIENCE_STORAGE_KEY)
}

export function heroCopyForAudience(
  audience: PublicAudience | null | undefined,
): PublicHeroCopy {
  return PUBLIC_HERO_COPY[audience ?? DEFAULT_PUBLIC_AUDIENCE]
}

export function welcomeModalCopyForLocale(
  locale: PublicUiLocale | null | undefined,
): PublicWelcomeModalCopy {
  return PUBLIC_WELCOME_MODAL_COPY[locale ?? DEFAULT_PUBLIC_UI_LOCALE]
}

/**
 * Section availability for the anonymous public experience (MEJ-03c).
 * `coming_soon` keeps the item visible with a «Próximamente» badge.
 */
export type PublicSectionAvailability = 'available' | 'coming_soon'

export type PublicHomeSectionId =
  | 'formacion-docente'
  | 'a-tu-ritmo'
  | 'recursos-cortos'
  | 'uno-a-uno'
  | 'club-debate'
  | 'cursos-destacados'

export interface PublicHomeSectionCopy {
  id: PublicHomeSectionId
  eyebrow: string
  title: string
  text: string
  href: string
  availability: PublicSectionAvailability
}

const TEACHER_HOME_SECTIONS: readonly PublicHomeSectionCopy[] = [
  {
    id: 'formacion-docente',
    eyebrow: 'Formación docente',
    title: 'Formación para profesores no nativos',
    text: 'Reciclá tu español y tu práctica docente con una comunidad que entiende tu contexto.',
    href: '/profesores-no-nativos',
    availability: 'available',
  },
  {
    id: 'a-tu-ritmo',
    eyebrow: 'A tu ritmo',
    title: 'Cursos online evergreen',
    text: 'Formación asíncrona para profes: contenidos que podés retomar cuando quieras.',
    href: '/cursos',
    availability: 'available',
  },
  {
    id: 'recursos-cortos',
    eyebrow: 'Recursos cortos',
    title: 'Píldoras educativas para profes',
    text: 'Ebooks y recursos gratuitos; suscribite a la newsletter con el tag del recurso.',
    href: '/pildoras-educativas',
    availability: 'available',
  },
  {
    id: 'uno-a-uno',
    eyebrow: '1:1',
    title: 'Mentorías individuales',
    text: 'Acompañamiento 1:1 para mejorar tu español y tu práctica docente.',
    href: '/mentorias',
    availability: 'available',
  },
  {
    id: 'club-debate',
    eyebrow: 'Club de debate',
    title: 'Blabla2Go',
    text: 'Club mensual para profes no nativos: conversación, material y comunidad.',
    href: '/blabla2go',
    availability: 'available',
  },
  {
    id: 'cursos-destacados',
    eyebrow: 'Cursos destacados',
    title: 'Publicados en el catálogo',
    text: 'Selección de cursos publicados para tu formación continua.',
    href: '/cursos',
    availability: 'available',
  },
] as const

const STUDENT_HOME_SECTIONS: readonly PublicHomeSectionCopy[] = [
  {
    id: 'a-tu-ritmo',
    eyebrow: 'A tu ritmo',
    title: 'Grabados para estudiantes',
    text: 'Cursos grabados para aprender español a tu ritmo, con materiales claros y práctica guiada.',
    href: '/cursos',
    availability: 'available',
  },
  {
    id: 'recursos-cortos',
    eyebrow: 'Recursos cortos',
    title: 'Píldoras para estudiantes',
    text: 'Recursos gratuitos y newsletter para aprender español con píldoras cortas.',
    href: '/pildoras-educativas',
    availability: 'available',
  },
  {
    id: 'uno-a-uno',
    eyebrow: '1:1',
    title: 'Clases individuales',
    text: 'Clases 1:1 con docentes de la academia. Reservá desde tu panel cuando tengas acceso.',
    href: '/mentorias',
    availability: 'available',
  },
  {
    id: 'club-debate',
    eyebrow: 'Club de debate',
    title: 'Club de debate para estudiantes',
    text: 'Todavía no hay una edición para estudiantes. Te avisamos cuando abra.',
    href: '/blabla2go',
    availability: 'coming_soon',
  },
  {
    id: 'cursos-destacados',
    eyebrow: 'Cursos destacados',
    title: 'Catálogo para estudiantes',
    text: 'Estamos preparando una selección de cursos destacados para estudiantes.',
    href: '/cursos',
    availability: 'coming_soon',
  },
] as const

export function homeSectionsForAudience(
  audience: PublicAudience | null | undefined,
): readonly PublicHomeSectionCopy[] {
  return audience === 'student' ? STUDENT_HOME_SECTIONS : TEACHER_HOME_SECTIONS
}

/** True when the content scope matches the visitor audience (or is shared). */
export function isAudienceVisible(
  scope: PublicContentScope,
  audience: PublicAudience | null | undefined,
): boolean {
  if (scope === 'shared') return true
  const effective = audience ?? DEFAULT_PUBLIC_AUDIENCE
  return scope === effective
}
