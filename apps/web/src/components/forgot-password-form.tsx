'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { ArrowLeft, Loader2, Moon, Sun } from 'lucide-react'
import { BrandMark } from '@/components/brand-mark'

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)
  const [dark, setDark] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    setError('')
    setLoading(true)
    try {
      const response = await fetch('/api/auth/password/forgot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      if (response.status === 429) {
        setError('Demasiados intentos. Esperá unos minutos e intentá de nuevo.')
        return
      }
      if (!response.ok) {
        setError('No pudimos procesar la solicitud. Revisá el email e intentá de nuevo.')
        return
      }
      setDone(true)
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
                Recuperar contraseña
              </h1>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                Te enviaremos un enlace si existe una cuenta con ese email.
              </p>
            </div>
            {done ? (
              <div
                className="rounded-[1.75rem] border border-border bg-surface p-6 sm:p-8"
                role="status"
              >
                <p className="text-sm leading-6">
                  Si hay una cuenta asociada a ese correo, vas a recibir
                  instrucciones para restablecer la contraseña. Revisá también
                  la carpeta de spam.
                </p>
                <Link
                  href="/login"
                  className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary"
                >
                  <ArrowLeft className="h-4 w-4" /> Volver al ingreso
                </Link>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="rounded-[1.75rem] border border-border bg-surface p-6 shadow-[0_24px_80px_-40px_rgba(170,21,27,.35)] sm:p-8"
              >
                <div className="space-y-5">
                  <div>
                    <label htmlFor="email" className="text-sm font-medium">
                      Email
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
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
                    disabled={loading}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      'Enviar enlace'
                    )}
                  </button>
                  <p className="text-center text-sm">
                    <Link href="/login" className="font-medium text-primary">
                      Volver al ingreso
                    </Link>
                  </p>
                </div>
              </form>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
