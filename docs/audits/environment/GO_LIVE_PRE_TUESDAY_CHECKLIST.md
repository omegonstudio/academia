# GO_LIVE_PRE_TUESDAY_CHECKLIST

**Fecha límite:** antes del martes **22/12/2026** (cambio DNS `spanish2go.online`).  
**Prohibido en este checklist:** cambiar DNS/TLS canónico, webhooks LIVE al dominio WP, pagos LIVE no supervisados.  
**Host PROD permitido:** `https://academia-prod.vercel.app`  
**Host QA:** `https://spanish2go.omegon.com.ar` / `academia-sigma-virid.vercel.app`

Marcar solo con evidencia. IDs → `GO_LIVE_EXECUTION_PLAN.md`.

---

## 0. Alcance

- [ ] GL-0-01 Marketing OOS confirmado (Producto)
- [ ] GL-0-02 Prohibición pagos LIVE no supervisados comunicada (Ops)
- [ ] GL-0-03 Neon QA ≠ PROD verificado en panel (Ops)
- [ ] GL-0-04 Freeze de features nuevas (Producto)
- [ ] GL-0-05 Decisión dueAt / aceptar #75 sin dueAt (Producto) — ver BLOCKERS
- [ ] GL-0-06 Decisión deuda GROUP vs meetingUrl (Producto) — ver BLOCKERS

---

## 1. Código / PR #31

- [ ] GL-1-01 Review diff (go-live + marketing acoplado)
- [ ] GL-1-02 CI completo verde (no solo Vercel) sobre tip del PR
- [ ] GL-1-03 Tests go-live pasados (debt, cancel charge, applications)
- [ ] GL-1-04 Nota: Marketing mergeado ≠ requisito ops
- [ ] GL-1-05 PR #31 mergeado a `qa`
- [ ] GL-1-06 Deploy Vercel `academia` (branch `qa`) Ready

**Estado al redactar (2026-12-18):** PR #31 OPEN / MERGEABLE / Vercel SUCCESS; CI Actions del PR **NOT_VERIFIED**.

---

## 2. QA — datos y registro

- [ ] GL-2-01 Snapshot Neon QA
- [ ] GL-2-02 `db:deploy` unpooled QA (incl. `20261218180000`, `20261218190000` + migraciones del PR)
- [ ] GL-2-03 `/registro` funciona + application PENDING
- [ ] GL-2-04 Approve → student + invite
- [ ] GL-2-05 Reject estable / no doble approve
- [ ] GL-2-06 Login multi-rol
- [ ] GL-2-07 Reset password (API ± mail)
- [ ] GL-2-08 Ownership student IDOR smoke
- [ ] GL-2-09 Reenviar invitación staff

---

## 3. QA — finanzas

- [ ] GL-3-01 Gate 0/1 clase OPEN + bloqueo 2ª
- [ ] GL-3-02 Membresía OPEN oculta meetingUrl
- [ ] GL-3-03 Cancel clase ± ventana 48h
- [ ] GL-3-04 Anular Charge OPEN (UI/API)
- [ ] GL-3-05 Charge CANCELLED no acepta succeedPayment
- [ ] GL-3-06 Caso GROUP enrollment OPEN documentado
- [ ] GL-3-07 MANUAL charge→payment→allocation (opcional si tiempo)
- [ ] GL-3-08 Producto acepta Ready sin dueAt **o** backlog fechado

---

## 4. QA — email

- [ ] GL-4-01 Resend QA configured (`email-status`)
- [ ] GL-4-02 Invite en inbox
- [ ] GL-4-03 Reset mail (si tiempo)
- [ ] GL-4-04 Notify pago/solicitud (si tiempo)
- [ ] GL-4-05 Vars Resend PROD **preparadas** en Vercel (sin depender del canónico)

---

## 5. QA — pagos TEST

- [ ] GL-5-01 MP/Stripe TEST + webhooks → host QA
- [ ] GL-5-02 Membresía sandbox → ACTIVE/FULL
- [ ] GL-5-03 1:1 o privada pagada
- [ ] GL-5-04 Submission MANUAL approve
- [ ] GL-5-05 Replay webhook idempotente (si tiempo)
- [ ] GL-5-06 Vars LIVE PROD preparadas; **webhooks canónicos NO registrados** aún

---

## 6. Meet / Zoom / lapse (prep)

- [ ] GL-6-01 Decisión: API Meet/Zoom vs URL manual para Conditions
- [ ] GL-6-02/03 Smoke QA según decisión
- [ ] GL-6-04 Creds PROD listas **o** política manual firmada
- [ ] GL-6-05 `MEMBERSHIP_LAPSE_*` apuntando a `academia-prod.vercel.app` (temporal OK)
- [ ] GL-6-06 Dry-run workflow lapse

---

## 7. PROD vía vercel.app (sin DNS)

- [ ] GL-7-01 Sign-off Producto: QA suficiente
- [ ] GL-7-02 Merge `qa` → `main`
- [ ] GL-7-03 Deploy `academia-prod` Ready
- [ ] GL-7-04 Snapshot Neon PROD
- [ ] GL-7-05 `db:deploy` PROD unpooled
- [ ] GL-7-06 Health + login en `academia-prod.vercel.app`
- [ ] GL-7-07 `/registro` + settings finance en vercel.app
- [ ] GL-7-08 CORS/`APP_PUBLIC_URL` permiten operar en vercel.app hasta martes

---

## Definition of Done — “listo para el martes”

Todo lo P0 de secciones 0–3, 4 (al menos GL-4-01/02 o riesgo aceptado), 5 (al menos un path QA), 7 (código+migrate+health vercel.app).

Al abrir el martes solo debe faltar: DNS → TLS → webhooks LIVE canónicos → Resend canónico → ensayos LIVE.

---

## No marcar aquí (martes)

- Cambio DNS `spanish2go.online`
- Quitar A Bluehost
- Health canónico
- Webhooks LIVE a `spanish2go.online`
- Ensayos LIVE

→ `GO_LIVE_TUESDAY_RUNBOOK.md`
