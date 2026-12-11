import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { ActivateAccountForm } from '@/components/activate-account-form'
import { getSession } from '@/lib/api'

export const metadata: Metadata = {
  title: 'Activar cuenta',
  robots: { index: false, follow: false },
}

export default async function ActivateAccountPage({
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
      <ActivateAccountForm initialToken={params.token ?? ''} />
    </Suspense>
  )
}
