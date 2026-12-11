import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { ResetPasswordForm } from '@/components/reset-password-form'
import { getSession } from '@/lib/api'

export const metadata: Metadata = {
  title: 'Restablecer contraseña',
  robots: { index: false, follow: false },
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const user = await getSession()
  if (user) {
    redirect('/dashboard')
  }
  const params = await searchParams
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm initialToken={params.token ?? ''} />
    </Suspense>
  )
}
