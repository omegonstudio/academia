'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import {
  STUDENT_LEVELS,
  type StudentApplication,
  type StudentApplicationStatus,
  type StudentLevel,
  type Teacher,
} from '@academia/shared'
import { DashboardShell, PageHeader } from '@/components/dashboard-shell'
import {
  Alert,
  Badge,
  Button,
  Field,
  Select,
  Skeleton,
} from '@/components/ui/primitives'
import {
  approveStudentApplicationBrowser,
  listStudentApplicationsBrowser,
  listTeachersBrowser,
  personFullName,
  rejectStudentApplicationBrowser,
} from '@/lib/api-browser'

function statusTone(
  status: StudentApplicationStatus,
): 'neutral' | 'success' | 'danger' {
  if (status === 'APPROVED') return 'success'
  if (status === 'REJECTED') return 'danger'
  return 'neutral'
}

function statusLabel(status: StudentApplicationStatus): string {
  switch (status) {
    case 'PENDING':
      return 'Pendiente'
    case 'APPROVED':
      return 'Aprobada'
    case 'REJECTED':
      return 'Rechazada'
    default:
      return status
  }
}

export default function StudentApplicationsPage() {
  const [filter, setFilter] = useState<StudentApplicationStatus | 'ALL'>(
    'PENDING',
  )
  const [rows, setRows] = useState<StudentApplication[]>([])
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busyId, setBusyId] = useState('')
  const [approveLevel, setApproveLevel] = useState<
    Record<string, StudentLevel>
  >({})
  const [approveTeacher, setApproveTeacher] = useState<Record<string, string>>(
    {},
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const [apps, teachersRes] = await Promise.all([
      listStudentApplicationsBrowser(
        filter === 'ALL' ? undefined : { status: filter },
      ),
      listTeachersBrowser(),
    ])
    if (!apps.ok) {
      setError(apps.message)
      setLoading(false)
      return
    }
    setRows(apps.data)
    const levels: Record<string, StudentLevel> = {}
    for (const row of apps.data) {
      levels[row.id] =
        row.selfReportedLevel ?? row.assignedLevel ?? ('A1' as StudentLevel)
    }
    setApproveLevel(levels)
    if (teachersRes.ok) {
      setTeachers(teachersRes.data.filter((t) => t.isActive))
    }
    setLoading(false)
  }, [filter])

  useEffect(() => {
    void load()
  }, [load])

  async function approve(row: StudentApplication) {
    const level = approveLevel[row.id] ?? 'A1'
    const teacherId = approveTeacher[row.id]
    setBusyId(row.id)
    setError('')
    setSuccess('')
    const result = await approveStudentApplicationBrowser(row.id, {
      level,
      ...(teacherId ? { teacherId } : {}),
    })
    setBusyId('')
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSuccess(
      `Aprobada: ${result.data.student.firstName} — se envió invitación de activación.`,
    )
    await load()
  }

  async function reject(row: StudentApplication) {
    setBusyId(row.id)
    setError('')
    setSuccess('')
    const result = await rejectStudentApplicationBrowser(row.id, {})
    setBusyId('')
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSuccess('Solicitud rechazada.')
    await load()
  }

  return (
    <DashboardShell title="Solicitudes">
      <PageHeader
        title="Solicitudes de inscripción"
        description="Registro público (/registro). Evaluá nivel, asigná docente si corresponde y aprobá para crear el alumno e invitarlo."
      />
      <p className="mb-4 text-sm">
        <Link href="/dashboard/students" className="underline">
          ← Volver a estudiantes
        </Link>
      </p>

      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Estado">
        {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map((value) => (
          <Button
            key={value}
            type="button"
            size="sm"
            variant={filter === value ? 'primary' : 'outline'}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {value === 'ALL' ? 'Todas' : statusLabel(value)}
          </Button>
        ))}
      </div>

      {error ? <Alert tone="danger">{error}</Alert> : null}
      {success ? <Alert tone="success">{success}</Alert> : null}

      {loading ? (
        <Skeleton className="h-40 w-full" />
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No hay solicitudes en este filtro.
        </p>
      ) : (
        <ul className="space-y-4">
          {rows.map((row) => (
            <li
              key={row.id}
              className="rounded-2xl border border-border bg-surface p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">
                    {row.firstName} {row.lastName}
                  </h2>
                  <p className="text-sm text-muted-foreground">{row.email}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Autodeclarado:{' '}
                    {row.selfReportedLevel ?? 'sin nivel'} ·{' '}
                    {new Date(row.createdAt).toLocaleString('es-AR')}
                  </p>
                  {row.goals ? (
                    <p className="mt-2 text-sm leading-6">{row.goals}</p>
                  ) : null}
                </div>
                <Badge tone={statusTone(row.status)}>
                  {statusLabel(row.status)}
                </Badge>
              </div>

              {row.status === 'PENDING' ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="Nivel de colocación" htmlFor={`lvl-${row.id}`}>
                    <Select
                      id={`lvl-${row.id}`}
                      value={approveLevel[row.id] ?? 'A1'}
                      onChange={(event) =>
                        setApproveLevel((current) => ({
                          ...current,
                          [row.id]: event.target.value as StudentLevel,
                        }))
                      }
                    >
                      {STUDENT_LEVELS.map((level) => (
                        <option key={level} value={level}>
                          {level}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field
                    label="Docente (opcional)"
                    htmlFor={`tch-${row.id}`}
                    hint="Compatible con el nivel elegido."
                  >
                    <Select
                      id={`tch-${row.id}`}
                      value={approveTeacher[row.id] ?? ''}
                      onChange={(event) =>
                        setApproveTeacher((current) => ({
                          ...current,
                          [row.id]: event.target.value,
                        }))
                      }
                    >
                      <option value="">Sin asignar ahora</option>
                      {teachers.map((teacher) => (
                        <option key={teacher.id} value={teacher.id}>
                          {personFullName(teacher)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <div className="flex flex-wrap gap-2 sm:col-span-2">
                    <Button
                      type="button"
                      disabled={busyId === row.id}
                      onClick={() => void approve(row)}
                    >
                      Aprobar e invitar
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      disabled={busyId === row.id}
                      onClick={() => void reject(row)}
                    >
                      Rechazar
                    </Button>
                  </div>
                </div>
              ) : null}

              {row.status === 'APPROVED' && row.studentId ? (
                <p className="mt-3 text-sm">
                  <Link
                    href={`/dashboard/students/${row.studentId}`}
                    className="text-primary underline-offset-2 hover:underline"
                  >
                    Ver ficha del estudiante
                  </Link>
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </DashboardShell>
  )
}
