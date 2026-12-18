'use client'

import { useCallback, useEffect, useState } from 'react'
import type { StudentTeacherCatalogEntry } from '@academia/shared'
import { Alert, Badge, Button, Skeleton } from '@/components/ui/primitives'
import {
  listStudentTeachersBrowser,
  personFullName,
  selectStudentTeacherBrowser,
  teacherAvailabilityLabels,
} from '@/lib/api-browser'

type StudentTeacherPickerProps = {
  /** When false (MEMBERSHIP_ONLY), show reactivation copy instead of catalog. */
  canSelect: boolean
}

/**
 * AMP-05: private teacher selector under the membership panel.
 * Catalog and assign require FULL academic access (enforced by API).
 */
export function StudentTeacherPicker({ canSelect }: StudentTeacherPickerProps) {
  const [teachers, setTeachers] = useState<StudentTeacherCatalogEntry[]>([])
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(
    null,
  )
  const [loading, setLoading] = useState(canSelect)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const load = useCallback(async () => {
    if (!canSelect) return
    setLoading(true)
    setError('')
    const result = await listStudentTeachersBrowser()
    setLoading(false)
    if (!result.ok) {
      setError(result.message)
      setTeachers([])
      return
    }
    setTeachers(result.data.teachers)
    setSelectedTeacherId(result.data.selectedTeacherId)
  }, [canSelect])

  useEffect(() => {
    void load()
  }, [load])

  async function selectTeacher(teacherId: string) {
    if (!canSelect || savingId) return
    setSavingId(teacherId)
    setError('')
    setSuccess('')
    const result = await selectStudentTeacherBrowser(teacherId)
    setSavingId(null)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSelectedTeacherId(result.data.teacherId)
    setSuccess('Profesor asignado.')
  }

  return (
    <section
      aria-labelledby="student-teacher-picker-heading"
      className="mb-8 rounded-2xl border border-border bg-surface p-6"
      data-testid="student-teacher-picker"
    >
      <h2
        id="student-teacher-picker-heading"
        className="text-lg font-semibold tracking-tight"
      >
        Tu profesor
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Elegí un profesor compatible con tu nivel. Podés cambiarlo cuando
        quieras.
      </p>

      {!canSelect ? (
        <div className="mt-5">
          <Alert tone="info">
            Reactivá tu membresía para ver el catálogo y elegir profesor.
          </Alert>
        </div>
      ) : null}

      {canSelect && error ? (
        <div className="mt-5">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}
      {canSelect && success ? (
        <div className="mt-5">
          <Alert tone="success">{success}</Alert>
        </div>
      ) : null}

      {canSelect && loading ? (
        <div className="mt-5 grid gap-3" role="status" aria-label="Cargando">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : null}

      {canSelect && !loading && teachers.length === 0 ? (
        <p className="mt-5 text-sm text-muted-foreground">
          No hay profesores disponibles para tu nivel por ahora.
        </p>
      ) : null}

      {canSelect && !loading && teachers.length > 0 ? (
        <ul className="mt-5 flex flex-col gap-3">
          {teachers.map((teacher) => {
            const selected = selectedTeacherId === teacher.id
            const busy = savingId === teacher.id
            return (
              <li
                key={teacher.id}
                className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-muted text-sm font-semibold">
                    {teacher.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={teacher.avatarUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      `${teacher.firstName.charAt(0)}${teacher.lastName.charAt(0)}`
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium">{personFullName(teacher)}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Badge tone="info">{teacher.levels.join(' · ')}</Badge>
                      <Badge tone="neutral">
                        {teacherAvailabilityLabels[teacher.availability]}
                      </Badge>
                      {selected ? (
                        <Badge tone="success">Seleccionado</Badge>
                      ) : null}
                    </div>
                  </div>
                </div>
                <Button
                  variant={selected ? 'outline' : 'primary'}
                  disabled={selected || Boolean(savingId)}
                  onClick={() => void selectTeacher(teacher.id)}
                  aria-pressed={selected}
                >
                  {busy
                    ? 'Guardando…'
                    : selected
                      ? 'Ya es tu profesor'
                      : 'Elegir'}
                </Button>
              </li>
            )
          })}
        </ul>
      ) : null}
    </section>
  )
}
