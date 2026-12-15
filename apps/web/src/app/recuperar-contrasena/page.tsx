import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { ForgotPasswordForm } from '@/components/forgot-password-form'
import { getSession } from '@/lib/api'

export const metadata: Metadata = {
  title: 'Recuperar contraseña',
  robots: { index: false, follow: false },
}

export default async function ForgotPasswordPage() {
  const user = await getSession()
  if (user) {
    redirect('/dashboard')
  }
  return (
    <Suspense fallback={null}>
      <ForgotPasswordForm />
    </Suspense>
  )
}
