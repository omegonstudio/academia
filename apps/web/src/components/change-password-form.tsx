'use client'

import { useState, type FormEvent } from 'react'
import { KeyRound, Loader2 } from 'lucide-react'
import { changePasswordBrowser } from '@/lib/api-browser'
import { Alert, Button, Input } from '@/components/ui/primitives'

export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    setError('')
    setSuccess('')

    if (newPassword.length < 12) {
      setError('La nueva contraseña debe tener al menos 12 caracteres.')
      return
    }
    if (newPassword !== confirm) {
      setError('Las contraseñas nuevas no coinciden.')
      return
    }
    if (newPassword === currentPassword) {
      setError('La nueva contraseña debe ser distinta a la actual.')
      return
    }

    setLoading(true)
    try {
      const result = await changePasswordBrowser({
        currentPassword,
        newPassword,
      })
      if (!result.ok) {
        setError(result.message)
        return
      }
      setCurrentPassword('')
      setNewPassword('')
      setConfirm('')
      setSuccess(
        'Contraseña actualizada. Te enviamos un aviso por correo si las notificaciones están activas.',
      )
    } catch {
      setError('No pudimos conectarnos. Revisá tu conexión e intentá de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
          <KeyRound className="size-4" aria-hidden="true" />
        </span>
        <div>
          <h3 className="font-semibold">Cambiar contraseña</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Usá tu contraseña actual y elegí una nueva de al menos 12 caracteres.
            Tu sesión actual sigue activa.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <div>
          <label htmlFor="current-password" className="text-sm font-medium">
            Contraseña actual
          </label>
          <Input
            id="current-password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            className="mt-2"
          />
        </div>
        <div>
          <label htmlFor="new-password" className="text-sm font-medium">
            Nueva contraseña
          </label>
          <Input
            id="new-password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className="mt-2"
          />
        </div>
        <div>
          <label htmlFor="confirm-password" className="text-sm font-medium">
            Confirmar nueva contraseña
          </label>
          <Input
            id="confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            className="mt-2"
          />
        </div>

        {error ? <Alert tone="danger">{error}</Alert> : null}
        {success ? <Alert tone="success">{success}</Alert> : null}

        <Button type="submit" disabled={loading} className="w-full sm:w-auto">
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Guardando…
            </>
          ) : (
            'Actualizar contraseña'
          )}
        </Button>
      </form>
    </section>
  )
}
