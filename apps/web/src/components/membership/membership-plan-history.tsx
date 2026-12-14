'use client'

import { useCallback, useEffect, useState } from 'react'
import type { MembershipPlan, MembershipPlanRevision } from '@academia/shared'
import { Alert, Button } from '@/components/ui/primitives'
import { listMembershipPlanHistoryBrowser } from '@/lib/api-browser'
import { formatMembershipPrice } from '@/lib/membership-plans'

type MembershipPlanHistoryProps = {
  plan: Pick<MembershipPlan, 'id' | 'name' | 'currency'>
  /** Bump to reload after the plan was edited. */
  version?: number
}

const DATE_FORMAT = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : DATE_FORMAT.format(date)
}

/**
 * Append-only list price history of one plan (S11-MEM-06). Informational:
 * existing subscriptions keep the price they were created with.
 */
export function MembershipPlanHistory({
  plan,
  version = 0,
}: MembershipPlanHistoryProps) {
  const [revisions, setRevisions] = useState<MembershipPlanRevision[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const result = await listMembershipPlanHistoryBrowser(plan.id)
    setLoading(false)
    if (!result.ok) {
      setRevisions([])
      setError(result.message)
      return
    }
    setRevisions(result.data)
  }, [plan.id])

  useEffect(() => {
    void load()
  }, [load, version])

  const headingId = `membership-history-heading-${plan.id}`

  return (
    <section
      aria-labelledby={headingId}
      className="mt-8 border-t border-border pt-6"
    >
      <h3 id={headingId} className="text-lg font-semibold">
        Historial de precios · {plan.name}
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Precio de lista tras cada cambio. Las suscripciones ya creadas conservan
        el precio con el que se contrataron.
      </p>

      {loading ? (
        <p className="mt-4 text-sm text-muted-foreground" role="status">
          Cargando historial…
        </p>
      ) : error ? (
        <div className="mt-4">
          <Alert>{error}</Alert>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => void load()}
          >
            Reintentar
          </Button>
        </div>
      ) : revisions.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Todavía no hay cambios registrados para este plan.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <caption className="sr-only">
              Historial de precios del plan {plan.name}, del más reciente al más
              antiguo
            </caption>
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="py-2 pr-3 font-semibold">Fecha</th>
                <th scope="col" className="px-3 py-2 font-semibold">Precio</th>
                <th scope="col" className="py-2 pl-3 font-semibold">Modificado por</th>
              </tr>
            </thead>
            <tbody>
              {revisions.map((revision) => (
                <tr key={revision.id} className="border-b border-border/60">
                  <th scope="row" className="py-2 pr-3 font-normal">
                    <time dateTime={revision.createdAt}>
                      {formatDate(revision.createdAt)}
                    </time>
                  </th>
                  <td className="px-3 py-2">
                    {formatMembershipPrice(
                      Number(revision.amountMinor) / 100,
                      revision.currency,
                    )}
                  </td>
                  <td className="py-2 pl-3">
                    {revision.changedByName ??
                      (revision.changedByUserId ? 'Usuario' : 'Alta inicial')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
