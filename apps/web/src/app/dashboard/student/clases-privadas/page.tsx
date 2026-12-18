'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Clock3, UserRound } from 'lucide-react'
import type { PrivateClassSlot, TeacherPrivateOffer } from '@academia/shared'
import { DashboardShell, PageHeader } from '@/components/dashboard-shell'
import { useSessionUser } from '@/components/session-provider'
import { Alert, Button, Skeleton } from '@/components/ui/primitives'
import {
  createPrivateClassBookingBrowser,
  listPrivateClassSlotsBrowser,
  listStudentPrivateClassOffersBrowser,
  personFullName,
} from '@/lib/api-browser'
import { isMembershipOnlyStudent } from '@/lib/auth-shell'
import { cn } from '@/lib/utils'

type Step = 'offer' | 'slot' | 'confirm'

function formatPrice(amountMinor: number, currency: string): string {
  try {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
    }).format(amountMinor / 100)
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${currency}`
  }
}

function formatSlot(iso: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

/**
 * Student self-serve private class purchase wizard (AMP-06).
 * Distinct from Membresía AMP-05 (change teacher only).
 */
export default function StudentPrivateClassesPage() {
  const user = useSessionUser()
  const accessPaused = isMembershipOnlyStudent(user)

  const [step, setStep] = useState<Step>('offer')
  const [offers, setOffers] = useState<TeacherPrivateOffer[]>([])
  const [slots, setSlots] = useState<PrivateClassSlot[]>([])
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [loading, setLoading] = useState(!accessPaused)
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selectedOffer = useMemo(
    () => offers.find((o) => o.id === selectedOfferId) ?? null,
    [offers, selectedOfferId],
  )

  const loadOffers = useCallback(async () => {
    if (accessPaused) return
    setLoading(true)
    setError(null)
    const result = await listStudentPrivateClassOffersBrowser()
    setLoading(false)
    if (!result.ok) {
      setError(result.message)
      setOffers([])
      return
    }
    setOffers(result.data)
  }, [accessPaused])

  useEffect(() => {
    void loadOffers()
  }, [loadOffers])

  async function loadSlots(offerId: string) {
    setSlotsLoading(true)
    setError(null)
    const from = new Date()
    const to = new Date(from.getTime() + 14 * 24 * 60 * 60 * 1000)
    const result = await listPrivateClassSlotsBrowser(
      offerId,
      from.toISOString(),
      to.toISOString(),
    )
    setSlotsLoading(false)
    if (!result.ok) {
      setError(result.message)
      setSlots([])
      return
    }
    setSlots(result.data)
  }

  async function onContinueFromOffer() {
    if (!selectedOfferId) return
    setStep('slot')
    setSelectedSlot(null)
    await loadSlots(selectedOfferId)
  }

  async function onConfirmBooking() {
    if (!selectedOfferId || !selectedSlot) return
    setPending(true)
    setError(null)
    const result = await createPrivateClassBookingBrowser({
      offerId: selectedOfferId,
      startsAt: selectedSlot,
    })
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    if (result.data.checkoutUrl) {
      window.location.assign(result.data.checkoutUrl)
      return
    }
    setError(
      'La reserva se creó pero no hay URL de pago. Revisá Finanzas para completar el cobro.',
    )
  }

  const steps = [
    { id: 'offer' as const, label: '¿Qué tipo de clase buscas?' },
    { id: 'slot' as const, label: 'Fecha y hora' },
    { id: 'confirm' as const, label: 'Tu información' },
  ]

  return (
    <DashboardShell title="Clases privadas">
      <PageHeader
        title="Clases privadas"
        description="Elegí docente, horario y pagá la clase. Para cambiar tu profesor asignado usá Mi membresía."
      />

      {accessPaused ? (
        <Alert tone="info">
          Reactivá tu membresía para adquirir clases privadas.
        </Alert>
      ) : null}

      {error ? <Alert tone="danger">{error}</Alert> : null}

      {!accessPaused ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-[14rem_1fr]">
          <aside
            className="rounded-2xl border border-border bg-surface p-4"
            aria-label="Pasos de la reserva"
          >
            <ol className="space-y-3">
              {steps.map((item) => {
                const active = step === item.id
                return (
                  <li
                    key={item.id}
                    className={cn(
                      'rounded-xl px-3 py-2 text-sm',
                      active
                        ? 'bg-primary/10 font-medium text-primary'
                        : 'text-muted-foreground',
                    )}
                  >
                    {item.label}
                  </li>
                )
              })}
            </ol>
          </aside>

          <div className="min-w-0">
            {step === 'offer' ? (
              <section aria-labelledby="private-offer-heading">
                <h2
                  id="private-offer-heading"
                  className="text-xl font-semibold tracking-tight"
                >
                  ¿Qué tipo de clase buscas?
                </h2>
                {loading ? (
                  <div className="mt-5 space-y-3">
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                  </div>
                ) : offers.length === 0 ? (
                  <p className="mt-5 text-sm text-muted-foreground">
                    Todavía no hay ofertas publicadas. Pedile a la academia que
                    publique clases 1:1 con precio.
                  </p>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {offers.map((offer) => {
                      const selected = selectedOfferId === offer.id
                      const name = personFullName({
                        firstName: offer.teacherFirstName,
                        lastName: offer.teacherLastName,
                      })
                      return (
                        <li key={offer.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedOfferId(offer.id)}
                            aria-pressed={selected}
                            className={cn(
                              'flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition',
                              selected
                                ? 'border-primary bg-primary/5'
                                : 'border-border bg-surface hover:bg-surface-muted',
                            )}
                          >
                            <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-muted">
                              {offer.avatarUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={offer.avatarUrl}
                                  alt=""
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <UserRound
                                  className="h-6 w-6 text-muted-foreground"
                                  aria-hidden
                                />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-start justify-between gap-2">
                                <span className="font-medium">
                                  {offer.title}
                                </span>
                                <span className="text-sm font-semibold text-primary">
                                  {formatPrice(
                                    offer.amountMinor,
                                    offer.currency,
                                  )}
                                </span>
                              </span>
                              <span className="mt-1 block text-sm text-muted-foreground">
                                Con {name}
                              </span>
                              <span className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                                <span className="inline-flex items-center gap-1">
                                  <Clock3 className="h-3.5 w-3.5" aria-hidden />
                                  {offer.durationMinutes} min
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <UserRound
                                    className="h-3.5 w-3.5"
                                    aria-hidden
                                  />
                                  1
                                </span>
                              </span>
                              <span className="mt-3 block text-xs text-muted-foreground">
                                Paquetes de N clases: Próximamente
                              </span>
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
                <div className="mt-6 flex justify-end">
                  <Button
                    type="button"
                    disabled={!selectedOfferId}
                    onClick={() => void onContinueFromOffer()}
                  >
                    Continuar
                  </Button>
                </div>
              </section>
            ) : null}

            {step === 'slot' ? (
              <section aria-labelledby="private-slot-heading">
                <h2
                  id="private-slot-heading"
                  className="text-xl font-semibold tracking-tight"
                >
                  Fecha y hora
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Horarios disponibles en los próximos 14 días.
                </p>
                {slotsLoading ? (
                  <div className="mt-5 space-y-3">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : slots.length === 0 ? (
                  <p className="mt-5 text-sm text-muted-foreground">
                    No hay huecos libres. El docente aún no cargó disponibilidad
                    o está completo.
                  </p>
                ) : (
                  <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                    {slots.map((slot) => {
                      const selected = selectedSlot === slot.startsAt
                      return (
                        <li key={slot.startsAt}>
                          <button
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setSelectedSlot(slot.startsAt)}
                            className={cn(
                              'w-full rounded-xl border px-3 py-3 text-left text-sm transition',
                              selected
                                ? 'border-primary bg-primary/5 font-medium'
                                : 'border-border hover:bg-surface-muted',
                            )}
                          >
                            {formatSlot(slot.startsAt)}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
                <div className="mt-6 flex flex-wrap justify-between gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setStep('offer')}
                  >
                    Atrás
                  </Button>
                  <Button
                    type="button"
                    disabled={!selectedSlot}
                    onClick={() => setStep('confirm')}
                  >
                    Continuar
                  </Button>
                </div>
              </section>
            ) : null}

            {step === 'confirm' && selectedOffer ? (
              <section aria-labelledby="private-confirm-heading">
                <h2
                  id="private-confirm-heading"
                  className="text-xl font-semibold tracking-tight"
                >
                  Confirmá y pagá
                </h2>
                <dl className="mt-5 space-y-3 rounded-2xl border border-border p-5 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Clase</dt>
                    <dd className="font-medium">{selectedOffer.title}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Docente</dt>
                    <dd className="font-medium">
                      {personFullName({
                        firstName: selectedOffer.teacherFirstName,
                        lastName: selectedOffer.teacherLastName,
                      })}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Horario</dt>
                    <dd className="font-medium">
                      {selectedSlot ? formatSlot(selectedSlot) : '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Precio</dt>
                    <dd className="font-semibold text-primary">
                      {formatPrice(
                        selectedOffer.amountMinor,
                        selectedOffer.currency,
                      )}
                    </dd>
                  </div>
                </dl>
                <div className="mt-6 flex flex-wrap justify-between gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={pending}
                    onClick={() => setStep('slot')}
                  >
                    Atrás
                  </Button>
                  <Button
                    type="button"
                    disabled={pending || !selectedSlot}
                    onClick={() => void onConfirmBooking()}
                  >
                    {pending ? 'Procesando…' : 'Ir a pagar'}
                  </Button>
                </div>
              </section>
            ) : null}
          </div>
        </div>
      ) : null}
    </DashboardShell>
  )
}
