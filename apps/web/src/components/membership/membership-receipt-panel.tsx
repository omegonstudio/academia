'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import type {
  PaymentSubmission,
  StudentMembershipCharge,
} from '@academia/shared'
import { Alert, Badge, Button, Field, Input, Textarea } from '@/components/ui/primitives'
import {
  createMembershipSubmissionBrowser,
  listMembershipSubmissionsBrowser,
  uploadMembershipReceiptBrowser,
} from '@/lib/api-browser'
import { formatMembershipPrice } from '@/lib/membership-plans'
import { minorToMajor } from '@/lib/membership-catalog'
import {
  RECEIPT_ACCEPT,
  receiptPanelMode,
  SUBMISSION_STATUS_LABELS,
  validateReceiptFile,
} from '@/lib/student-membership'

type MembershipReceiptPanelProps = {
  charge: StudentMembershipCharge
  /** Re-sync membership state (e.g. after staff approval). */
  onRefresh: () => void
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Transfer-receipt path for the OPEN membership charge (MEM-05d). It only
 * reports the transfer: access is activated by the backend once staff approve
 * the receipt and the Payment succeeds — never by this form.
 */
export function MembershipReceiptPanel({
  charge,
  onRefresh,
}: MembershipReceiptPanelProps) {
  const [submissions, setSubmissions] = useState<PaymentSubmission[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [paidAt, setPaidAt] = useState(todayIso())
  const [note, setNote] = useState('')
  const [file, setFile] = useState<File | null>(null)
  // Remounts the uncontrolled file input after a successful upload.
  const [fileInputKey, setFileInputKey] = useState(0)

  const load = useCallback(async () => {
    const result = await listMembershipSubmissionsBrowser()
    setLoading(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSubmissions(result.data)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const { mode, submission } = receiptPanelMode(submissions, charge.id)
  const amountLabel = formatMembershipPrice(
    minorToMajor(charge.amountMinor),
    charge.currency,
  )

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const fileError = validateReceiptFile(file)
    if (fileError) {
      setError(fileError)
      return
    }
    setBusy(true)
    setError(null)
    setSuccess(null)
    try {
      let target = mode === 'attach' ? submission : null
      if (!target) {
        const created = await createMembershipSubmissionBrowser({
          chargeId: charge.id,
          reportedAmountMinor: charge.amountMinor,
          reportedCurrency: charge.currency,
          paidAt: new Date(`${paidAt}T12:00:00.000Z`).toISOString(),
          ...(note.trim() ? { studentNote: note.trim() } : {}),
        })
        if (!created.ok) {
          setError(created.message)
          return
        }
        target = created.data
      }
      const uploaded = await uploadMembershipReceiptBrowser(target.id, file!)
      await load()
      if (!uploaded.ok) {
        setError(
          `${uploaded.message} Tu transferencia quedó registrada: volvé a adjuntar el archivo.`,
        )
        return
      }
      setFile(null)
      setFileInputKey((key) => key + 1)
      setNote('')
      setSuccess(
        'Recibimos tu comprobante. Tu acceso se activa cuando el equipo lo confirme.',
      )
      onRefresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      aria-labelledby="membership-receipt-heading"
      className="mb-8 rounded-2xl border border-border bg-surface p-6"
      data-testid="membership-receipt-panel"
    >
      <h2
        id="membership-receipt-heading"
        className="text-lg font-semibold tracking-tight"
      >
        Pagar por transferencia
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Si ya transferiste {amountLabel}, adjuntá el comprobante. Lo revisamos
        manualmente y, al confirmarlo, activamos tu membresía.
      </p>

      {loading ? (
        <p className="mt-4 text-sm text-muted-foreground" role="status">
          Cargando comprobantes…
        </p>
      ) : null}

      {submission && mode !== 'form' ? (
        <p
          className="mt-4 flex flex-wrap items-center gap-2 text-sm"
          role="status"
        >
          <Badge tone={mode === 'review' ? 'info' : 'warning'}>
            {SUBMISSION_STATUS_LABELS[submission.status]}
          </Badge>
          {mode === 'review'
            ? 'Comprobante enviado. Estamos revisándolo.'
            : 'Registramos tu transferencia, falta adjuntar el archivo.'}
        </p>
      ) : null}

      {submission?.status === 'NEEDS_CORRECTION' && mode === 'form' ? (
        <div className="mt-4">
          <Alert tone="info">
            Necesitamos una corrección.
            {submission.adminNote ? ` ${submission.adminNote}` : ''} Enviá un
            nuevo comprobante.
          </Alert>
        </div>
      ) : null}

      {error ? (
        <div className="mt-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}
      {success ? (
        <div className="mt-4">
          <Alert tone="success">{success}</Alert>
        </div>
      ) : null}

      {!loading && mode !== 'review' ? (
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="mt-5 grid max-w-xl gap-4"
          noValidate
        >
          {mode === 'form' ? (
            <>
              <Field
                label="Fecha de la transferencia"
                htmlFor="receipt-paid-at"
              >
                <Input
                  id="receipt-paid-at"
                  type="date"
                  required
                  max={todayIso()}
                  value={paidAt}
                  onChange={(event) => setPaidAt(event.target.value)}
                />
              </Field>
              <Field
                label="Nota (opcional)"
                htmlFor="receipt-note"
                hint="Por ejemplo, el banco o el titular de la cuenta."
              >
                <Textarea
                  id="receipt-note"
                  maxLength={1000}
                  className="min-h-20"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </Field>
            </>
          ) : null}
          <Field
            label="Comprobante"
            htmlFor="receipt-file"
            hint="PDF, JPG, PNG o WebP. Máximo 5 MB."
          >
            <Input
              key={fileInputKey}
              id="receipt-file"
              type="file"
              accept={RECEIPT_ACCEPT}
              required
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </Field>
          <div>
            <Button type="submit" disabled={busy || !file} aria-busy={busy}>
              {busy ? 'Enviando…' : 'Enviar comprobante'}
            </Button>
          </div>
        </form>
      ) : null}
    </section>
  )
}
