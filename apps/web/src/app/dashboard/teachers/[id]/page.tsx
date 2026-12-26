'use client'

import Link from 'next/link'
import { use, useCallback, useEffect, useState } from 'react'
import { notFound, useRouter } from 'next/navigation'
import { ArrowLeft, Edit3 } from 'lucide-react'
import type {
  Course,
  FrozenAcademyPercentage,
  Teacher,
  TeacherAvailability,
  TeacherAvailabilityWindow,
  TeacherLevel,
  TeacherPrivateOffer,
} from '@academia/shared'
import { TEACHER_AVAILABILITIES, TEACHER_LEVELS } from '@academia/shared'
import { DashboardShell, PageHeader } from '@/components/dashboard-shell'
import { useSessionUser } from '@/components/session-provider'
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Field,
  Input,
  Select,
  Skeleton,
} from '@/components/ui/primitives'
import {
  clearTeacherAvatarBrowser,
  createTeacherAvailabilityWindowBrowser,
  createTeacherPrivateOfferBrowser,
  deactivateTeacherBrowser,
  getTeacherBrowser,
  listAdminPrivateClassOffersBrowser,
  listCoursesBrowser,
  listTeacherAvailabilityWindowsBrowser,
  personFullName,
  purgeTeacherBrowser,
  teacherAvailabilityLabels,
  updateTeacherBrowser,
  updateTeacherPrivateOfferBrowser,
  uploadTeacherAvatarBrowser,
} from '@/lib/api-browser'

const DAY_LABELS = [
  'Dom',
  'Lun',
  'Mar',
  'Mié',
  'Jue',
  'Vie',
  'Sáb',
] as const

function formatWindowMinutes(minute: number): string {
  const h = Math.floor(minute / 60)
  const m = minute % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}
import { canEditCompensationUi } from '@/lib/stage1-identity'
import {
  formatSplitPair,
  overrideSelectValue,
  parseOverrideSelectValue,
  teacherOverridePercentageOptions,
} from '@/lib/teacher-compensation'

function availabilityTone(
  availability: TeacherAvailability,
): 'success' | 'warning' | 'neutral' {
  if (availability === 'AVAILABLE') return 'success'
  if (availability === 'LIMITED') return 'warning'
  return 'neutral'
}

export default function TeacherDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const user = useSessionUser()
  const canEditCompensation = canEditCompensationUi(user.role)
  const [teacher, setTeacher] = useState<Teacher | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [confirmDeactivate, setConfirmDeactivate] = useState(false)
  const [confirmPurge, setConfirmPurge] = useState(false)
  const [saving, setSaving] = useState(false)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [windows, setWindows] = useState<TeacherAvailabilityWindow[]>([])
  const [offers, setOffers] = useState<TeacherPrivateOffer[]>([])
  const [oneToOneCourses, setOneToOneCourses] = useState<Course[]>([])
  const [offerCourseId, setOfferCourseId] = useState('')
  const [offerTitle, setOfferTitle] = useState('')
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    levels: ['A1'] as TeacherLevel[],
    availability: 'AVAILABLE' as TeacherAvailability,
    academyPercentageOverride: null as FrozenAcademyPercentage | null,
  })

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const result = await getTeacherBrowser(id)
    setLoading(false)
    if (!result.ok) {
      if (result.status === 404) {
        setTeacher(null)
        return
      }
      setError(result.message)
      return
    }
    setTeacher(result.data)
    setEditForm({
      firstName: result.data.firstName,
      lastName: result.data.lastName,
      levels: [...result.data.levels],
      availability: result.data.availability,
      academyPercentageOverride: result.data.academyPercentageOverride,
    })
    const [windowResult, offersResult, coursesResult] = await Promise.all([
      listTeacherAvailabilityWindowsBrowser(id),
      listAdminPrivateClassOffersBrowser(),
      listCoursesBrowser(),
    ])
    if (offersResult.ok) {
      setOffers(offersResult.data.filter((offer) => offer.teacherId === id))
    }
    if (coursesResult.ok) {
      const priced = coursesResult.data.filter(
        (course) =>
          course.isActive &&
          (course.serviceType === 'ONE_TO_ONE_60' ||
            course.serviceType === 'ONE_TO_ONE_90') &&
          course.amountMinor !== null &&
          course.currency !== null,
      )
      setOneToOneCourses(priced)
      setOfferCourseId((current) => current || priced[0]?.id || '')
      setOfferTitle((current) => current || priced[0]?.name || '')
    }
    if (windowResult.ok) setWindows(windowResult.data)
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  if (!loading && !teacher && !error) {
    notFound()
  }

  async function saveEdits() {
    if (!teacher || saving) return
    if (editForm.levels.length === 0) {
      setError('Seleccioná al menos un nivel CEFR.')
      return
    }
    setSaving(true)
    setError('')
    const result = await updateTeacherBrowser(teacher.id, {
      firstName: editForm.firstName,
      lastName: editForm.lastName,
      levels: editForm.levels,
      availability: editForm.availability,
      ...(canEditCompensation
        ? { academyPercentageOverride: editForm.academyPercentageOverride }
        : {}),
    })
    setSaving(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setTeacher(result.data)
    setEditing(false)
  }

  async function confirmSoftDelete() {
    if (!teacher || saving) return
    setSaving(true)
    setError('')
    const result = await deactivateTeacherBrowser(teacher.id)
    setSaving(false)
    setConfirmDeactivate(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setTeacher(result.data)
  }

  async function reactivate() {
    if (!teacher || saving) return
    setSaving(true)
    setError('')
    const result = await updateTeacherBrowser(teacher.id, { isActive: true })
    setSaving(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setTeacher(result.data)
  }

  async function confirmHardDelete() {
    if (!teacher || saving) return
    setSaving(true)
    setError('')
    const result = await purgeTeacherBrowser(teacher.id)
    setSaving(false)
    setConfirmPurge(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    router.push('/dashboard/teachers')
  }

  return (
    <DashboardShell title="Detalle de profesor">
      <Link
        href="/dashboard/teachers"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Volver a profesores
      </Link>
      {loading ? (
        <div className="grid gap-4">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : teacher ? (
        <>
          <PageHeader
            eyebrow="Perfil docente"
            title={personFullName(teacher)}
            description={teacher.email}
            action={
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setEditing(!editing)}
                  disabled={saving}
                >
                  <Edit3 />
                  {editing ? 'Cancelar' : 'Editar'}
                </Button>
                {teacher.isActive ? (
                  <Button
                    variant="danger"
                    onClick={() => setConfirmDeactivate(true)}
                    disabled={saving}
                  >
                    Desactivar
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => void reactivate()}
                      disabled={saving}
                    >
                      {saving ? 'Reactivando…' : 'Reactivar'}
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => setConfirmPurge(true)}
                      disabled={saving}
                    >
                      Borrar definitivamente
                    </Button>
                  </>
                )}
              </div>
            }
          />
          {error ? (
            <div className="mb-5">
              <Alert>{error}</Alert>
            </div>
          ) : null}
          <Card className="mb-5 p-6">
            <h2 className="font-semibold">Avatar</h2>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <span className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-surface-muted text-lg font-semibold">
                {teacher.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={teacher.avatarUrl}
                    alt={`Avatar de ${personFullName(teacher)}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  `${teacher.firstName.charAt(0)}${teacher.lastName.charAt(0)}`
                )}
              </span>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex">
                  <span className="sr-only">Subir avatar</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={avatarBusy}
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      event.target.value = ''
                      if (!file) return
                      setAvatarBusy(true)
                      setError('')
                      void uploadTeacherAvatarBrowser(teacher.id, file).then(
                        (result) => {
                          setAvatarBusy(false)
                          if (!result.ok) {
                            setError(result.message)
                            return
                          }
                          setTeacher(result.data)
                        },
                      )
                    }}
                  />
                  <span className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold transition hover:bg-surface-muted disabled:opacity-50">
                    {avatarBusy ? 'Subiendo…' : 'Subir imagen'}
                  </span>
                </label>
                {teacher.avatarUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={avatarBusy}
                    onClick={() => {
                      setAvatarBusy(true)
                      void clearTeacherAvatarBrowser(teacher.id).then(
                        (result) => {
                          setAvatarBusy(false)
                          if (!result.ok) {
                            setError(result.message)
                            return
                          }
                          setTeacher(result.data)
                        },
                      )
                    }}
                  >
                    Quitar
                  </Button>
                ) : null}
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              JPEG, PNG o WebP · máx. 2 MB. Se usa en el selector de clases
              privadas.
            </p>
          </Card>
          <Card className="mb-5 p-6">
            <h2 className="font-semibold">Ofertas de clases privadas</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Precio desde el curso 1:1. Publicá para el catálogo del estudiante.
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {offers.length === 0 ? (
                <li className="text-muted-foreground">Sin ofertas aún.</li>
              ) : (
                offers.map((offer) => (
                  <li
                    key={offer.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-3 py-2"
                  >
                    <span>
                      {offer.title} · {offer.durationMinutes} min ·{' '}
                      {(offer.amountMinor / 100).toFixed(2)} {offer.currency}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={saving}
                      onClick={() => {
                        setSaving(true)
                        void updateTeacherPrivateOfferBrowser(offer.id, {
                          isActive: !offer.isActive,
                        }).then((result) => {
                          setSaving(false)
                          if (!result.ok) {
                            setError(result.message)
                            return
                          }
                          setOffers((prev) =>
                            prev.map((row) =>
                              row.id === offer.id ? result.data : row,
                            ),
                          )
                        })
                      }}
                    >
                      {offer.isActive ? 'Desactivar' : 'Activar'}
                    </Button>
                  </li>
                ))
              )}
            </ul>
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <Field label="Curso 1:1" htmlFor="private-offer-course">
                <Select
                  id="private-offer-course"
                  value={offerCourseId}
                  onChange={(event) => {
                    const nextId = event.target.value
                    setOfferCourseId(nextId)
                    const course = oneToOneCourses.find((c) => c.id === nextId)
                    if (course) setOfferTitle(course.name)
                  }}
                >
                  {oneToOneCourses.length === 0 ? (
                    <option value="">Sin cursos 1:1 con precio</option>
                  ) : (
                    oneToOneCourses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.name} ({course.serviceType})
                      </option>
                    ))
                  )}
                </Select>
              </Field>
              <Field label="Título público" htmlFor="private-offer-title">
                <Input
                  id="private-offer-title"
                  value={offerTitle}
                  onChange={(event) => setOfferTitle(event.target.value)}
                  maxLength={160}
                />
              </Field>
              <div className="flex items-end">
                <Button
                  type="button"
                  disabled={saving || !offerCourseId || !offerTitle.trim()}
                  onClick={() => {
                    setSaving(true)
                    setError('')
                    void createTeacherPrivateOfferBrowser({
                      teacherId: teacher.id,
                      courseId: offerCourseId,
                      title: offerTitle.trim(),
                    }).then((result) => {
                      setSaving(false)
                      if (!result.ok) {
                        setError(result.message)
                        return
                      }
                      setOffers((prev) => [...prev, result.data])
                    })
                  }}
                >
                  Publicar oferta
                </Button>
              </div>
            </div>
          </Card>
          <Card className="mb-5 p-6">
            <h2 className="font-semibold">Disponibilidad (clases privadas)</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Ventanas semanales UTC para el wizard del estudiante.
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {windows.length === 0 ? (
                <li className="text-muted-foreground">Sin ventanas aún.</li>
              ) : (
                windows.map((window) => (
                  <li key={window.id}>
                    {DAY_LABELS[window.dayOfWeek] ?? `Día ${window.dayOfWeek}`}:{' '}
                    {formatWindowMinutes(window.startMinute)}–
                    {formatWindowMinutes(window.endMinute)} ({window.timezone})
                  </li>
                ))
              )}
            </ul>
            <Button
              type="button"
              className="mt-4"
              variant="outline"
              disabled={saving}
              onClick={() => {
                setSaving(true)
                void createTeacherAvailabilityWindowBrowser(teacher.id, {
                  dayOfWeek: 1,
                  startMinute: 10 * 60,
                  endMinute: 14 * 60,
                  timezone: 'UTC',
                }).then((result) => {
                  setSaving(false)
                  if (!result.ok) {
                    setError(result.message)
                    return
                  }
                  setWindows((prev) => [...prev, result.data])
                })
              }}
            >
              Agregar Lun 10:00–14:00 UTC
            </Button>
          </Card>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="p-6">
              <h2 className="font-semibold">Información personal</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Info label="Nombre" value={teacher.firstName} />
                <Info label="Apellido" value={teacher.lastName} />
                <Info label="Email" value={teacher.email} />
                <div>
                  <p className="text-xs text-muted-foreground">Estado</p>
                  <div className="mt-2">
                    <Badge tone={teacher.isActive ? 'success' : 'neutral'}>
                      {teacher.isActive ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </div>
                </div>
              </div>
            </Card>
            <Card className="p-6">
              <h2 className="font-semibold">Información académica</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Niveles</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {teacher.levels.map((level) => (
                      <Badge key={level} tone="info">
                        {level}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Disponibilidad</p>
                  <div className="mt-2">
                    <Badge tone={availabilityTone(teacher.availability)}>
                      {teacherAvailabilityLabels[teacher.availability]}
                    </Badge>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-muted-foreground">
                    Reparto efectivo
                  </p>
                  <p className="mt-2 text-sm font-medium">
                    {formatSplitPair(teacher.effectiveAcademyPercentage)}
                    {teacher.academyPercentageOverride === null ||
                    teacher.academyPercentageOverride === undefined
                      ? ' (config. academia)'
                      : ' (especial de este docente)'}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                La disponibilidad se mantiene separada del estado activo del
                perfil.
              </p>
            </Card>
          </div>
          {editing ? (
            <Card className="mt-5 p-6">
              <h2 className="font-semibold">Editar profesor</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="Nombre" htmlFor="teacher-edit-first">
                  <Input
                    id="teacher-edit-first"
                    value={editForm.firstName}
                    onChange={(event) =>
                      setEditForm((current) => ({
                        ...current,
                        firstName: event.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Apellido" htmlFor="teacher-edit-last">
                  <Input
                    id="teacher-edit-last"
                    value={editForm.lastName}
                    onChange={(event) =>
                      setEditForm((current) => ({
                        ...current,
                        lastName: event.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Email" htmlFor="teacher-edit-email">
                  <Input
                    id="teacher-edit-email"
                    value={teacher.email}
                    type="email"
                    disabled
                    aria-describedby="teacher-email-readonly-hint"
                  />
                  <p
                    id="teacher-email-readonly-hint"
                    className="mt-1 text-xs text-muted-foreground"
                  >
                    El email no se edita desde este formulario.
                  </p>
                </Field>
                <fieldset className="sm:col-span-2">
                  <legend className="text-sm font-medium text-foreground">
                    Niveles que enseña
                  </legend>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Seleccioná uno o más niveles CEFR.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {TEACHER_LEVELS.map((level) => {
                      const checked = editForm.levels.includes(level)
                      return (
                        <label
                          key={level}
                          className="inline-flex items-center gap-2 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              setEditForm((current) => ({
                                ...current,
                                levels: checked
                                  ? current.levels.filter(
                                      (item) => item !== level,
                                    )
                                  : [...current.levels, level],
                              }))
                            }}
                          />
                          {level}
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
                <Field
                  label="Disponibilidad"
                  htmlFor="teacher-edit-availability"
                >
                  <Select
                    id="teacher-edit-availability"
                    value={editForm.availability}
                    onChange={(event) =>
                      setEditForm((current) => ({
                        ...current,
                        availability: event.target
                          .value as TeacherAvailability,
                      }))
                    }
                  >
                    {TEACHER_AVAILABILITIES.map((availability) => (
                      <option key={availability} value={availability}>
                        {teacherAvailabilityLabels[availability]}
                      </option>
                    ))}
                  </Select>
                </Field>
                {canEditCompensation ? (
                  <Field
                    label="Reparto academia / profesor"
                    htmlFor="teacher-edit-split"
                    hint="Vacío = % global de la academia. Los cobros ya congelados no cambian."
                  >
                    <Select
                      id="teacher-edit-split"
                      value={overrideSelectValue(
                        editForm.academyPercentageOverride,
                      )}
                      onChange={(event) =>
                        setEditForm((current) => ({
                          ...current,
                          academyPercentageOverride: parseOverrideSelectValue(
                            event.target.value,
                          ),
                        }))
                      }
                    >
                      <option value="">Usar % de la academia</option>
                      {teacherOverridePercentageOptions().map((pct) => (
                        <option key={pct} value={pct}>
                          {formatSplitPair(pct)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                ) : null}
              </div>
              <Button
                className="mt-5"
                onClick={() => void saveEdits()}
                disabled={saving}
              >
                {saving ? 'Guardando...' : 'Guardar cambios'}
              </Button>
            </Card>
          ) : null}
          {confirmDeactivate ? (
            <ConfirmDialog
              title="¿Querés desactivar este profesor?"
              description="Dejará de tener actividad. Vas a poder verlo en Inactivos, reactivarlo o contactarlo más adelante."
              confirmLabel="Desactivar"
              onConfirm={() => {
                void confirmSoftDelete()
              }}
              onClose={() => setConfirmDeactivate(false)}
            />
          ) : null}
          {confirmPurge ? (
            <ConfirmDialog
              title="¿Borrar este profesor de forma definitiva?"
              description="Esta acción elimina el perfil y el acceso de la base de datos. No se puede deshacer. Si tiene grupos, asignaciones o liquidaciones, el sistema lo va a impedir y el registro seguirá inactivo."
              confirmLabel="Borrar definitivamente"
              onConfirm={() => {
                void confirmHardDelete()
              }}
              onClose={() => setConfirmPurge(false)}
            />
          ) : null}
        </>
      ) : (
        <div>
          <Alert>{error || 'No pudimos cargar el profesor.'}</Alert>
          <Button className="mt-3" variant="outline" onClick={() => void load()}>
            Reintentar
          </Button>
        </div>
      )}
    </DashboardShell>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-2 text-sm font-medium">{value}</p>
    </div>
  )
}
