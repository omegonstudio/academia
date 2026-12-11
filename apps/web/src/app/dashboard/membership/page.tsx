'use client'

import { useCallback, useEffect, useState } from 'react'
import { DashboardShell } from '@/components/dashboard-shell'
import { MembershipAdminPanel } from '@/components/membership/membership-admin-panel'
import { MembershipBenefits } from '@/components/membership/membership-benefits'
import { MembershipHeader } from '@/components/membership/membership-header'
import { MembershipPauseInfo } from '@/components/membership/membership-pause-info'
import { MembershipPlans } from '@/components/membership/membership-plans'
import { useSessionUser } from '@/components/session-provider'
import { Alert } from '@/components/ui/primitives'
import {
  ACADEMIC_ACCESS_PAUSED_MESSAGE,
  ACADEMIC_ACCESS_PAUSED_TITLE,
  isMembershipOnlyStudent,
} from '@/lib/auth-shell'
import { getMembershipCatalogBrowser } from '@/lib/api-browser'
import { apiPlanToUiPlan } from '@/lib/membership-catalog'
import {
  MEMBERSHIP_BENEFITS,
  MEMBERSHIP_PLANS,
  type MembershipPlan,
} from '@/lib/membership-plans'

/**
 * Membership plans UI (Nivel Plata). Plans and prices come from
 * `GET /membership/catalog` (DECISIONS #65); the static reference data is only
 * a fallback when the catalog cannot be loaded. Selection is local-only until
 * checkout lands (S11-MEM-05).
 */
export default function MembershipPage() {
  const user = useSessionUser()
  const [plans, setPlans] = useState<readonly MembershipPlan[]>([])
  const [benefits, setBenefits] = useState<readonly string[]>(MEMBERSHIP_BENEFITS)
  const [loading, setLoading] = useState(true)
  const [usingFallback, setUsingFallback] = useState(false)
  const [catalogError, setCatalogError] = useState('')
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)

  const loadCatalog = useCallback(async () => {
    const result = await getMembershipCatalogBrowser()
    setLoading(false)
    if (!result.ok) {
      setPlans(MEMBERSHIP_PLANS)
      setBenefits(MEMBERSHIP_BENEFITS)
      setUsingFallback(true)
      setCatalogError(result.message)
      return
    }
    setUsingFallback(false)
    setCatalogError('')
    setPlans(result.data.plans.map(apiPlanToUiPlan))
    setBenefits(result.data.benefits)
  }, [])

  useEffect(() => {
    void loadCatalog()
  }, [loadCatalog])

  const isStaffAdmin = user.role === 'SUPER_ADMIN' || user.role === 'DIRECTOR'
  const isStaffReader = isStaffAdmin || user.role === 'ADMINISTRATIVE'
  const isStudent = user.role === 'STUDENT'
  const accessPaused = isMembershipOnlyStudent(user)
  const pageTitle = isStudent ? 'Mi membresía' : 'Membresía'

  if (user.role === 'TEACHER') {
    return (
      <DashboardShell title="Membresía">
        <Alert tone="info">
          La membresía Nivel Plata es para alumnos. Si necesitás acceso, pedilo
          a dirección.
        </Alert>
      </DashboardShell>
    )
  }

  return (
    <DashboardShell title={pageTitle}>
      {accessPaused ? (
        <div className="mb-6" data-testid="academic-access-paused">
          <Alert tone="info">
            <strong className="font-semibold">
              {ACADEMIC_ACCESS_PAUSED_TITLE}.
            </strong>{' '}
            {ACADEMIC_ACCESS_PAUSED_MESSAGE}
          </Alert>
        </div>
      ) : null}
      {isStaffReader ? (
        <MembershipAdminPanel
          canEdit={isStaffAdmin}
          onChanged={() => void loadCatalog()}
        />
      ) : null}
      <MembershipHeader />
      {usingFallback ? (
        <div className="mb-6">
          <Alert tone="info">
            {catalogError} Mostrando precios de referencia: pueden no estar
            actualizados.
          </Alert>
        </div>
      ) : null}
      {loading ? (
        <p className="text-sm text-muted-foreground" role="status">
          Cargando planes…
        </p>
      ) : (
        <MembershipPlans
          plans={plans}
          selectedPlanId={selectedPlanId}
          onSelectPlan={setSelectedPlanId}
        />
      )}
      <MembershipBenefits benefits={benefits} />
      <MembershipPauseInfo />
    </DashboardShell>
  )
}
