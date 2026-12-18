'use client'

import { useState, type FormEvent } from 'react'
import { STUDENT_LEVELS, type StudentLevel } from '@academia/shared'
import { Alert, Button, Field, Input, Select } from '@/components/ui/primitives'
import { submitStudentApplicationPublicBrowser } from '@/lib/api-browser'

export function StudentRegistrationForm() {
  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [selfReportedLevel, setSelfReportedLevel] = useState<
    StudentLevel | ''
  >('')
  const [goals, setGoals] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (pending) return
    setError('')
    setPending(true)
    const result = await submitStudentApplicationPublicBrowser({
      email,
      firstName,
      lastName,
      ...(selfReportedLevel ? { selfReportedLevel } : {}),
      ...(goals.trim() ? { goals: goals.trim() } : {}),
    })
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSuccess(true)
  }

  if (success) {
    return (
      <Alert tone="success">
        Recibimos tu solicitud. El equipo la revisará y te va a contactar por
        email cuando esté aprobada (con el link para activar tu cuenta).
      </Alert>
    )
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-5 rounded-2xl border border-border bg-surface p-6 shadow-[0_24px_80px_-40px_rgba(170,21,27,.35)] sm:p-8"
      noValidate
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre" htmlFor="reg-first">
          <Input
            id="reg-first"
            name="firstName"
            autoComplete="given-name"
            required
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
          />
        </Field>
        <Field label="Apellido" htmlFor="reg-last">
          <Input
            id="reg-last"
            name="lastName"
            autoComplete="family-name"
            required
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
          />
        </Field>
      </div>
      <Field label="Email" htmlFor="reg-email">
        <Input
          id="reg-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Field
        label="Nivel aproximado (opcional)"
        htmlFor="reg-level"
        hint="Si no estás seguro, dejalo en blanco; el equipo lo evalúa."
      >
        <Select
          id="reg-level"
          name="selfReportedLevel"
          value={selfReportedLevel}
          onChange={(event) =>
            setSelfReportedLevel(event.target.value as StudentLevel | '')
          }
        >
          <option value="">Prefiero que lo evalúen</option>
          {STUDENT_LEVELS.map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="¿Qué buscás? (opcional)" htmlFor="reg-goals">
        <textarea
          id="reg-goals"
          name="goals"
          rows={3}
          maxLength={2000}
          value={goals}
          onChange={(event) => setGoals(event.target.value)}
          className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
        />
      </Field>
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? 'Enviando…' : 'Enviar solicitud'}
      </Button>
    </form>
  )
}
