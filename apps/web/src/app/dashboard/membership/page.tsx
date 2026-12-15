'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import type { StudentMembershipResponse } from '@academia/shared'
import { DashboardShell } from '@/components/dashboard-shell'
import { MembershipAdminPanel } from '@/components/membership/membership-admin-panel'
import { MembershipBenefits } from '@/components/membership/membership-benefits'
import { MembershipHeader } from '@/components/membership/membership-header'
import { MembershipPauseInfo } from '@/components/membership/membership-pause-info'
import { MembershipPlans } from '@/components/membership/membership-plans'
import { MembershipReceiptPanel } from '@/components/membership/membership-receipt-panel'
import { MembershipStudentPanel } from '@/components/membership/membership-student-panel'
import { StudentTeacherPicker } from '@/components/membership/student-teacher-picker'
import { useSessionUser } from '@/components/session-provider'
import { Alert } from '@/components/ui/primitives'
import {
  ACADEMIC_ACCESS_PAUSED_MESSAGE,
  ACADEMIC_ACCESS_PAUSED_TITLE,
  isMembershipOnlyStudent,
} from '@/lib/auth-shell'
import {
  checkoutMembershipBrowser,
  getMembershipCatalogBrowser,
  getStudentMembershipBrowser,
  payMembershipChargeBrowser,
} from '@/lib/api-browser'
import { apiPlanToUiPlan } from '@/lib/membership-catalog'
import {
  MEMBERSHIP_BENEFITS,
  MEMBERSHIP_PLANS,
  type MembershipPlan,
} from '@/lib/membership-plans'
import { NO_CHECKOUT_URL_MESSAGE } from '@/lib/student-finance'
import { membershipCtaMode } from '@/lib/student-membership'

/**
 * Membership plans UI (Nivel Plata). Plans and prices come from
 * `GET /membership/catalog` (DECISIONS #65); the static reference data is only
 * a fallback when the catalog cannot be loaded. Students check out through
 * `/students/me/membership/checkout` + the membership pay path; access is only
 * granted by the backend once the Payment is SUCCEEDED (S11-MEM-05, #65/#66).
 */
export default function MembershipPage() {
  const user = useSessionUser()
  const [plans, setPlans] = useState<readonly MembershipPlan[]>([])
  const [benefits, setBenefits] = useState<readonly string[]>(MEMBERSHIP_BENEFITS)
  const [loading, setLoading] = useState(true)
  const [usingFallback, setUsingFallback] = useState(false)
  const [catalogError, setCatalogError] = useState('')
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const router = useRouter()
  const [membership, setMembership] = useState<StudentMembershipResponse | null>(
    null,
  )
  const [membershipError, setMembershipError] = useState<string | null>(null)
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  const [returnedFromProvider, setReturnedFromProvider] = useState(false)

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

  const isStudent = user.role === 'STUDENT'

  const loadMembership = useCallback(async () => {
    const result = await getStudentMembershipBrowser()
    if (!result.ok) {
      setMembershipError(result.message)
      return
    }
    setMembershipError(null)
    setMembership(result.data)
    // The layout session is server-rendered: re-sync it once the backend
    // reports a different scope (e.g. payment confirmed → FULL).
    if (result.data.accessScope !== user.accessScope) router.refresh()
  }, [router, user.accessScope])

  useEffect(() => {
    if (!isStudent) return
    setReturnedFromProvider(
      new URLSearchParams(window.location.search).get('paid') === '1',
    )
    void loadMembership()
  }, [isStudent, loadMembership])

  const selectedPlan = plans.find((plan) => plan.id === selectedPlanId) ?? null
  const ctaMode = membership ? membershipCtaMode(membership) : 'none'

  async function handleCheckout() {
    if (!membership || checkoutBusy) return
    const planId =
      ctaMode === 'resume'
        ? membership.subscription?.planId
        : selectedPlan?.planId
    if (!planId) return
    setCheckoutBusy(true)
    setCheckoutError(null)
    try {
      const checkout = await checkoutMembershipBrowser(planId)
      if (!checkout.ok) {
        setCheckoutError(checkout.message)
        return
      }
      const pay = await payMembershipChargeBrowser(checkout.data.charge.id)
      if (!pay.ok) {
        setCheckoutError(pay.message)
        await loadMembership()
        return
      }
      if (pay.data.checkoutUrl) {
        window.location.assign(pay.data.checkoutUrl)
        return
      }
      setCheckoutError(NO_CHECKOUT_URL_MESSAGE)
      await loadMembership()
    } finally {
      setCheckoutBusy(false)
    }
  }

  const isStaffAdmin = user.role === 'SUPER_ADMIN' || user.role === 'DIRECTOR'
  const isStaffReader = isStaffAdmin || user.role === 'ADMINISTRATIVE'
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
      {isStudent && membershipError ? (
        <div className="mb-6">
          <Alert tone="danger">{membershipError}</Alert>
        </div>
      ) : null}
      {isStudent && membership ? (
        <MembershipStudentPanel
          state={membership}
          mode={ctaMode}
          selectedPlan={selectedPlan}
          busy={checkoutBusy}
          error={checkoutError}
          confirming={
            returnedFromProvider &&
            membership.subscription?.status !== 'ACTIVE'
          }
          onCheckout={() => void handleCheckout()}
          onRefresh={() => void loadMembership()}
        />
      ) : null}
      {isStudent ? (
        <StudentTeacherPicker canSelect={!accessPaused} />
      ) : null}
      {isStudent && membership?.openCharge ? (
        <MembershipReceiptPanel
          charge={membership.openCharge}
          onRefresh={() => void loadMembership()}
        />
      ) : null}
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
