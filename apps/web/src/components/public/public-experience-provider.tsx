'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  DEFAULT_PUBLIC_AUDIENCE,
  DEFAULT_PUBLIC_UI_LOCALE,
  PUBLIC_EXPERIENCE_VERSION,
  PUBLIC_LOCALE_OPTIONS,
  readPublicExperience,
  welcomeModalCopyForLocale,
  writePublicExperience,
  type PublicAudience,
  type PublicExperiencePreference,
  type PublicUiLocale,
} from '@/lib/public-experience'

interface PublicExperienceContextValue {
  audience: PublicAudience
  locale: PublicUiLocale | null
  hasChosen: boolean
  ready: boolean
}

const PublicExperienceContext = createContext<PublicExperienceContextValue>({
  audience: DEFAULT_PUBLIC_AUDIENCE,
  locale: null,
  hasChosen: false,
  ready: false,
})

export function usePublicExperience(): PublicExperienceContextValue {
  return useContext(PublicExperienceContext)
}

/** Safe outside provider — returns null so shells can default to teacher nav. */
export function usePublicExperienceOptional(): PublicExperienceContextValue | null {
  return useContext(PublicExperienceContext)
}

function WelcomeExperienceModal({
  onChoose,
}: {
  onChoose: (audience: PublicAudience, locale: PublicUiLocale) => void
}) {
  const titleId = useId()
  const languageGroupId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const [draftLocale, setDraftLocale] = useState<PublicUiLocale>(
    DEFAULT_PUBLIC_UI_LOCALE,
  )
  const copy = welcomeModalCopyForLocale(draftLocale)
  const isRtl = draftLocale === 'ar'

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const node = dialogRef.current
    const focusables = node?.querySelectorAll<HTMLElement>(
      'button:not([disabled])',
    )
    focusables?.[0]?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        return
      }
      if (event.key !== 'Tab' || !node) return
      const items = Array.from(
        node.querySelectorAll<HTMLElement>('button:not([disabled])'),
      )
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown, true)
    }
  }, [])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/55 p-6 motion-reduce:transition-none"
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        dir={isRtl ? 'rtl' : 'ltr'}
        className="w-full max-w-[38.5rem] rounded-2xl border border-border bg-surface p-7 shadow-xl sm:p-10"
      >
        <div
          role="group"
          aria-labelledby={languageGroupId}
          className="mb-7"
        >
          <p
            id={languageGroupId}
            className="mb-4 text-center text-sm font-medium uppercase tracking-[0.12em] text-muted-foreground"
          >
            {copy.languageGroupLabel}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {PUBLIC_LOCALE_OPTIONS.map((option) => {
              const selected = option.locale === draftLocale
              return (
                <button
                  key={option.locale}
                  type="button"
                  aria-label={option.name}
                  aria-pressed={selected}
                  onClick={() => setDraftLocale(option.locale)}
                  className={
                    selected
                      ? 'flex h-14 min-w-14 items-center justify-center rounded-xl border border-primary bg-primary/10 px-3 text-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
                      : 'flex h-14 min-w-14 items-center justify-center rounded-xl border border-border bg-background px-3 text-2xl transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
                  }
                >
                  <span aria-hidden="true">{option.flag}</span>
                </button>
              )
            })}
          </div>
        </div>

        <h2
          id={titleId}
          className="text-balance text-center text-3xl font-semibold tracking-tight sm:text-4xl"
        >
          {copy.title}
        </h2>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onChoose('student', draftLocale)}
            className="flex min-h-[9.6rem] flex-col items-center justify-center rounded-2xl border-2 border-border bg-background px-6 py-9 text-center text-lg font-semibold shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary hover:bg-primary/15 hover:text-primary hover:shadow-[0_12px_32px_-12px_color-mix(in_oklab,var(--primary)_55%,transparent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            {copy.studentLabel}
          </button>
          <button
            type="button"
            onClick={() => onChoose('teacher', draftLocale)}
            className="flex min-h-[9.6rem] flex-col items-center justify-center rounded-2xl border-2 border-border bg-background px-6 py-9 text-center text-lg font-semibold shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary hover:bg-primary/15 hover:text-primary hover:shadow-[0_12px_32px_-12px_color-mix(in_oklab,var(--primary)_55%,transparent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            {copy.teacherLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export function PublicExperienceProvider({
  children,
  showWelcomeModal = false,
}: {
  children: ReactNode
  /** Only `/` should pass true so the one-shot modal is not repeated on subpages. */
  showWelcomeModal?: boolean
}) {
  const [preference, setPreference] = useState<PublicExperiencePreference | null>(
    null,
  )
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setPreference(readPublicExperience())
    setReady(true)
  }, [])

  const choose = useCallback(
    (audience: PublicAudience, locale: PublicUiLocale) => {
      const next: PublicExperiencePreference = {
        audience,
        locale,
        version: PUBLIC_EXPERIENCE_VERSION,
      }
      writePublicExperience(next)
      setPreference(next)
    },
    [],
  )

  const value = useMemo<PublicExperienceContextValue>(
    () => ({
      audience: preference?.audience ?? DEFAULT_PUBLIC_AUDIENCE,
      locale: preference?.locale ?? null,
      hasChosen: preference !== null,
      ready,
    }),
    [preference, ready],
  )

  const shouldShowModal = showWelcomeModal && ready && preference === null

  return (
    <PublicExperienceContext.Provider value={value}>
      {children}
      {shouldShowModal ? <WelcomeExperienceModal onChoose={choose} /> : null}
    </PublicExperienceContext.Provider>
  )
}
