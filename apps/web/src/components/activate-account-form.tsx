'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowLeft, Loader2, Moon, Sun } from 'lucide-react'
import { BrandMark } from '@/components/brand-mark'

export function ActivateAccountForm({
  initialToken,
}: {
  initialToken: string
}) {
  const router = useRouter()
  const [token] = useState(initialToken)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [dark, setDark] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    setError('')
    if (password.length < 12) {
      setError('La contraseña debe tener al menos 12 caracteres.')
      return
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.')
      return
    }
    if (!token) {
      setError('Falta el enlace de activación. Pedí uno nuevo a la academia.')
      return
    }
    setLoading(true)
    try {
      const response = await fetch('/api/auth/invitations/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      if (response.status === 429) {
        setError('Demasiados intentos. Esperá unos minutos e intentá de nuevo.')
        return
      }
      if (!response.ok) {
        setError(
          'Este enlace no es válido o ya venció. Pedí uno nuevo a la academia.',
        )
        return
      }
      router.replace('/login?activated=ok')
      router.refresh()
    } catch {
      setError('No pudimos conectarnos. Revisá tu conexión e intentá de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main
      className={
        dark
          ? 'dark min-h-screen bg-background text-foreground'
          : 'min-h-screen bg-background text-foreground'
      }
    >
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-6 lg:px-8">
        <header className="flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-3"
            aria-label="spanish2go, inicio"
          >
            <BrandMark size={40} />
          </Link>
          <button
            type="button"
            onClick={() => setDark(!dark)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border text-muted-foreground transition hover:bg-surface-muted"
            aria-label={dark ? 'Usar modo claro' : 'Usar modo oscuro'}
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>
        <div className="flex flex-1 items-center justify-center py-12">
          <section className="w-full max-w-md">
            <div className="mb-8 text-center">
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Activar cuenta
              </h1>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                Elegí una contraseña de al menos 12 caracteres para completar tu
                acceso.
              </p>
            </div>
            <form
              onSubmit={handleSubmit}
              className="rounded-[1.75rem] border border-border bg-surface p-6 shadow-[0_24px_80px_-40px_rgba(170,21,27,.35)] sm:p-8"
            >
              <div className="space-y-5">
                <div>
                  <label htmlFor="password" className="text-sm font-medium">
                    Contraseña
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={12}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="mt-2 h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                  />
                </div>
                <div>
                  <label htmlFor="confirm" className="text-sm font-medium">
                    Confirmar contraseña
                  </label>
                  <input
                    id="confirm"
                    name="confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={12}
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    className="mt-2 h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                  />
                </div>
                {error ? (
                  <p role="alert" className="text-sm text-destructive">
                    {error}
                  </p>
                ) : null}
                <button
                  type="submit"
                  disabled={loading || !token}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Activar e ingresar'
                  )}
                </button>
                <p className="text-center text-sm">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 font-medium text-primary"
                  >
                    <ArrowLeft className="h-4 w-4" /> Volver al ingreso
                  </Link>
                </p>
              </div>
            </form>
          </section>
        </div>
      </div>
    </main>
  )
}
