'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { useSessionUser } from '@/components/session-provider'
import {
  isMembershipOnlyPathAllowed,
  isMembershipOnlyStudent,
  MEMBERSHIP_ONLY_HOME,
} from '@/lib/auth-shell'

/**
 * Keeps MEMBERSHIP_ONLY students inside the membership/settings shell
 * (S11-MEM-04, #66). Forbidden dashboard routes redirect to the membership
 * page, which renders the persistent "acceso pausado" notice. The API is the
 * real boundary (403 ACADEMIC_ACCESS_PAUSED); this only avoids dead screens.
 */
export function AccessScopeGate({ children }: { children: ReactNode }) {
  const user = useSessionUser()
  const pathname = usePathname()
  const router = useRouter()
  const paused = isMembershipOnlyStudent(user)
  const blocked = paused && !isMembershipOnlyPathAllowed(pathname)

  useEffect(() => {
    if (blocked) router.replace(MEMBERSHIP_ONLY_HOME)
  }, [blocked, router])

  if (blocked) {
    return (
      <p className="p-8 text-sm text-muted-foreground" role="status">
        Tu acceso académico está pausado. Te llevamos a tu membresía…
      </p>
    )
  }

  return <>{children}</>
}
