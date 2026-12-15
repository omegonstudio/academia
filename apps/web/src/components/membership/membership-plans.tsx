'use client'

import { MembershipPlanCard } from '@/components/membership/membership-plan-card'
import type { MembershipPlan } from '@/lib/membership-plans'

type MembershipPlansProps = {
  plans: readonly MembershipPlan[]
  selectedPlanId: string | null
  onSelectPlan: (planId: string) => void
}

export function MembershipPlans({
  plans,
  selectedPlanId,
  onSelectPlan,
}: MembershipPlansProps) {
  return (
    <section aria-labelledby="membership-plans-heading">
      <h2 id="membership-plans-heading" className="sr-only">
        Planes de membresía
      </h2>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {plans.map((plan) => (
          <MembershipPlanCard
            key={plan.id}
            plan={plan}
            selected={selectedPlanId === plan.id}
            onSelect={onSelectPlan}
          />
        ))}
      </div>
    </section>
  )
}
