# Go-live MVP — semana (sin marketing / sin packs N)

Objetivo: **pagos, mails, Meet/Zoom y registro dual** operativos en PROD.
Marketing Mailchimp/blog y paquetes N clases quedan **fuera** de este cutover.

Detalle de entorno: [`DEPLOY-CHECKLIST.md`](./DEPLOY-CHECKLIST.md).

---

## D0–D1 — Resend (QA + PROD) — **PENDIENTE OPS**

Estado 2026-12-18: `email-status` → `enabled:false, configured:false` en QA.  
Lista priorizada: [`audits/environment/OPS_PENDING_OWNER.md`](./audits/environment/OPS_PENDING_OWNER.md).

En Vercel project `academia` (QA) y `academia-prod` (PROD), Production scope:

| Variable | Valor |
| --- | --- |
| `NOTIFICATIONS_ENABLED` | `true` |
| `RESEND_API_KEY` | key del workspace Resend del tier |
| `RESEND_FROM_EMAIL` | sender verificado (QA: DEV; Prod: dominio Prod / vercel.app hasta martes) |
| `APP_PUBLIC_URL` | QA: `https://spanish2go.omegon.com.ar` · PROD ahora: `https://academia-prod.vercel.app` · martes: `https://spanish2go.online` |

Verificación:

1. `GET /api/notifications/email-status` (sesión Director) → `{ enabled: true, configured: true }`.
2. Smoke inbox (usar buzón real):
   - Alta alumno **sin** password → mail `ACCOUNT_ACTIVATION_INVITED`.
   - Forgot password → `PASSWORD_RESET_REQUESTED`.
   - Pago confirmado (sandbox/live) → `PAYMENT_SUCCEEDED`.
   - Clase con `meetingUrl` nuevo → `CLASS_MEETING_LINK`.
3. En ficha alumno: botón **Reenviar invitación** si la cuenta aún no activó.

---

## D0–D2 — DNS + Mercado Pago / Stripe

### DNS / TLS

- [x] QA: `spanish2go.omegon.com.ar` → Vercel (health OK).
- [ ] Prod: `spanish2go.online` → **solo** Vercel (quitar A Bluehost `162.241.230.134`) — **martes 22/12**.
- [ ] Smoke: `https://spanish2go.online/api/health` → `configuration: pass`, `database: pass`.

### Pagos

| Tier | Tokens | Webhooks |
| --- | --- | --- |
| QA | MP/Stripe **TEST** | `…/api/finance/webhooks/mercado-pago` y `…/stripe` |
| PROD | MP/Stripe **live** + webhook secrets | mismos paths en `spanish2go.online` |

También: `API_PUBLIC_URL` = origen canónico del tier (return/webhook base).

Ensayo supervisado por flujo:

1. Membresía: checkout → webhook → `ACTIVE` + `accessScope=FULL`.
2. Clase 1:1 / privada AMP-06: booking → pago → booking CONFIRMADO.
3. Comprobante transferencia: submission → approve → Payment SUCCEEDED.

### Lapse cron

GitHub secrets + Vercel:

- `MEMBERSHIP_LAPSE_API_URL`
- `MEMBERSHIP_LAPSE_CRON_SECRET`

Workflow: `.github/workflows/membership-lapse.yml`.

---

## D1–D2 — Meet / Zoom

En el servicio **API** del tier (no `NEXT_PUBLIC_*`):

| Proveedor | Vars |
| --- | --- |
| Google Meet | `GOOGLE_MEET_CLIENT_ID`, `GOOGLE_MEET_CLIENT_SECRET`, `GOOGLE_MEET_REFRESH_TOKEN` (+ `GOOGLE_MEET_CALENDAR_ID` opcional) |
| Zoom | `ZOOM_ACCOUNT_ID`, `ZOOM_CLIENT_ID`, `ZOOM_CLIENT_SECRET`, `ZOOM_HOST_USER_ID` |

Smoke (Director/Admin con permiso de clases):

1. `GET /api/google-meet/status` / `GET /api/zoom/status` → `configured: true`.
2. Crear clase con Meet → URL + evento Calendar.
3. Crear clase con Zoom → URL + `zoomMeetingId`.
4. Update/cancel remotes best-effort; mutación local gana.
5. Alumno/profe ven el link; mail `CLASS_MEETING_LINK` si Resend on.

Fallback MVP: URL manual https si un proveedor falla.

---

## Producto de la semana (código) — entregado

| Pieza | Rutas |
| --- | --- |
| Alta staff (existente) | `/dashboard/students` → invite + **Reenviar invitación** |
| Solicitud pública + aprobación | `/registro` → bandeja `/dashboard/students/applications` (#74) |
| Finanzas UX | `/dashboard/finance` — tabs Membresía / Clases / Matrícula + crear liquidación + anular cargo OPEN |
| Acceso clase + cancelación cobro (#75) | Tope 1 clase adeudada; paquete OPEN oculta `meetingUrl`; aviso cancelación configurable; `studentName` en cargos |
| Membresía + AMP-06 | labels de origen en cargos; link Membresía ↔ Finanzas |
| Migraciones | `20261218180000_student_applications` + `20261218190000_finance_cancellation_notice` (aplicar en Neon QA/PROD) |

---

## Fuera de alcance esta semana

- Marketing (contactos, campañas, blog admin/público).
- Packs N clases («Próximamente»).
- Auto-renovación membresía / payouts automáticos al docente.
- Registro que active User sin aprobación staff.
