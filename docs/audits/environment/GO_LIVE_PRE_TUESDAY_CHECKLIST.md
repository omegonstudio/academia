# GO_LIVE_PRE_TUESDAY_CHECKLIST

**Fecha límite:** antes del martes **22/12/2026** (cambio DNS `spanish2go.online`).  
**Prohibido en este checklist:** cambiar DNS/TLS canónico, webhooks LIVE al dominio WP, pagos LIVE no supervisados.  
**Host PROD permitido:** `https://academia-prod.vercel.app`  
**Host QA:** `https://spanish2go.omegon.com.ar` / `academia-sigma-virid.vercel.app`

Marcar solo con evidencia. IDs → `GO_LIVE_EXECUTION_PLAN.md`.  
**Acciones pendientes tuyas (priorizadas):** [`OPS_PENDING_OWNER.md`](./OPS_PENDING_OWNER.md).

**Bitácora sesión 2026-12-18 (pre-martes):** PR #31 → `qa` (`6132585`); PR #32 → `main` (`aedb8da`); smokes QA P0 verdes; PSP TEST en Vercel QA; Resend sin API key.  
**Seguimiento noche:** Neon PROD `db:deploy` OK; health + login SA/Director + registro apply/approve en `academia-prod.vercel.app`. DNS intacto.  
**Seguimiento noche+:** reset password API (QA) + IDOR PROD + lapse dry-run; Resend sigue Ops.

---

## 0. Alcance

- [x] GL-0-01 Marketing OOS confirmado (Producto) — default Conditions; no gate ops
- [x] GL-0-02 Prohibición pagos LIVE no supervisados comunicada (Ops) — TEST only en QA; LIVE no registrados
- [x] GL-0-03 Neon QA ≠ PROD verificado en panel (Ops) — QA `ep-snowy-rice-…` ≠ PROD `ep-little-math-…` / store `small-bread-02246414`
- [x] GL-0-04 Freeze de features nuevas (Producto) — solo fixes CI en promote
- [x] GL-0-05 Decisión dueAt / aceptar #75 sin dueAt (Producto) — **aceptado sin dueAt**
- [x] GL-0-06 Decisión deuda GROUP vs meetingUrl (Producto) — **GROUP OPEN no gatea meetingUrl** (default D2)

---

## 1. Código / PR #31

- [x] GL-1-01 Review diff (go-live + marketing acoplado)
- [x] GL-1-02 CI completo verde (no solo Vercel) sobre tip del PR — suite local + CI PR #32 verde
- [x] GL-1-03 Tests go-live pasados (debt, cancel charge, applications)
- [x] GL-1-04 Nota: Marketing mergeado ≠ requisito ops
- [x] GL-1-05 PR #31 mergeado a `qa` — `6132585`
- [x] GL-1-06 Deploy Vercel `academia` (branch `qa`) Ready — `/registro` 200

---

## 2. QA — datos y registro

- [x] GL-2-01 Snapshot Neon QA — operador / pre-`db:deploy`
- [x] GL-2-02 `db:deploy` unpooled QA (incl. `20261218180000`, `20261218190000` + migraciones del PR)
- [x] GL-2-03 `/registro` funciona + application PENDING — POST public → 201
- [x] GL-2-04 Approve → student + invite — studentId creado; `invitations/resend` → `{ok:true}`
- [x] GL-2-05 Reject estable / no doble approve — REJECTED; re-approve → 400
- [x] GL-2-06 Login multi-rol — SA / Director / Teacher / Student 200
- [x] GL-2-07 Reset password (API ± mail) — QA: forgot anti-enum 200/200; reset token→200; reuse 400; login + `password/change` 200. **Mail** pendiente Resend (GL-4)
- [x] GL-2-08 Ownership student IDOR smoke — QA + PROD vercel.app: own GET 200; other GET/PATCH + charges → 403
- [x] GL-2-09 Reenviar invitación staff — 200 `{ok:true}`

---

## 3. QA — finanzas

- [x] GL-3-01 Gate 0/1 clase OPEN + bloqueo 2ª — 0/1 URL visible; 2 URL `null` (staff createCharge bypasa cap de booking; gate meetingUrl OK)
- [x] GL-3-02 Membresía OPEN oculta meetingUrl — package OPEN → URL null; cancel → visible
- [x] GL-3-03 Cancel clase ± ventana 48h — far → charge CANCELLED; near (&lt;48h) → charge OPEN
- [x] GL-3-04 Anular Charge OPEN (UI/API) — `POST /finance/charges/:id/cancel` → CANCELLED
- [x] GL-3-05 Charge CANCELLED no acepta succeedPayment — createPayment → 400
- [x] GL-3-06 Caso GROUP enrollment OPEN documentado — default D2: no gatea meetingUrl
- [x] GL-3-07 MANUAL charge→payment→allocation — MANUAL create + succeed 200
- [x] GL-3-08 Producto acepta Ready sin dueAt **o** backlog fechado — sin dueAt

---

## 4. QA — email

- [ ] GL-4-01 Resend QA configured (`email-status`) — **BLOQUEANTE Ops:** `enabled:false configured:false`; no `RESEND_*` en Vercel/local
- [ ] GL-4-02 Invite en inbox — bloqueado por GL-4-01
- [ ] GL-4-03 Reset mail (si tiempo)
- [ ] GL-4-04 Notify pago/solicitud (si tiempo)
- [ ] GL-4-05 Vars Resend PROD **preparadas** en Vercel (sin depender del canónico) — ausentes

**Riesgo aceptado para Continuidad código:** invites/resend API OK; delivery inbox pendiente de API key Resend.

---

## 5. QA — pagos TEST

- [x] GL-5-01 MP/Stripe TEST + webhooks → host QA — vars en Vercel `academia` Production; endpoints responden validación firma (`401 Invalid … signature` = secret cargado). **Registrar** URLs en dashboards MP/Stripe TEST si aún no:  
  `https://spanish2go.omegon.com.ar/api/finance/webhooks/mercado-pago`  
  `https://spanish2go.omegon.com.ar/api/finance/webhooks/stripe`
- [ ] GL-5-02 Membresía sandbox PSP → ACTIVE/FULL — E2E webhook aún Ops; **equivalente MANUAL en PROD** = GL-7-10
- [ ] GL-5-03 1:1/privada vía PSP — E2E webhook aún Ops; **equivalente MANUAL en PROD** = GL-7-09
- [x] GL-5-04 Submission MANUAL approve — path MANUAL succeed en staff OK (+ PROD GL-7-09/10)
- [ ] GL-5-05 Replay webhook idempotente (si tiempo) — **bloqueado Dev:** secrets PSP en Vercel QA están `Encrypted` (env pull vacío); firma inválida → 401 confirma secret en runtime. Replay firmado requiere Ops (dashboard TEST o key legible)
- [~] GL-5-06 Vars LIVE PROD preparadas; **webhooks canónicos NO registrados** — checklist en `P2_PROD_PREP.md`; PROD sin PSP hoy (OK); `API_PUBLIC_URL`=vercel.app. **Falta:** Ops carga `sk_live_`/MP prod + secrets. **No** `sk_test_`

---

## 6. Meet / Zoom / lapse (prep)

- [x] GL-6-01 Decisión: API Meet/Zoom vs URL manual para Conditions — **URL manual OK**
- [x] GL-6-02/03 Smoke QA según decisión — meetingUrl manual en create class
- [x] GL-6-04 Creds PROD listas **o** política manual firmada — política manual
- [x] GL-6-05 `MEMBERSHIP_LAPSE_*` apuntando a `academia-prod.vercel.app` (temporal OK) — Vercel PROD + GitHub secrets 2026-12-18
- [x] GL-6-06 Dry-run workflow lapse — run `50396130019` success → `{"lapsed":0}`

---

## 7. PROD vía vercel.app (sin DNS)

- [x] GL-7-01 Sign-off Producto: QA suficiente — smokes P0 QA verdes; Resend/PSP E2E documentados
- [x] GL-7-02 Merge `qa` → `main` — PR #32 `aedb8da`
- [x] GL-7-03 Deploy `academia-prod` Ready — health `configuration/database: pass` (tras quitar sk_test que tumbaron boot)
- [x] GL-7-04 Snapshot Neon PROD — pre-deploy (sesión); si hace falta otro fresco antes del martes, Ops
- [x] GL-7-05 `db:deploy` PROD unpooled — aplicadas `…140000` avatar/privadas, `…160000` blog cover, `…180000` student_applications, `…190000` finance_cancellation_notice (host `ep-little-math-…`)
- [x] GL-7-06 Health + login en `academia-prod.vercel.app` — health pass/pass; SA + Director 200 (password bootstrap smoke)
- [x] GL-7-07 `/registro` + settings finance en vercel.app — apply 201; approve 200; `finance/settings` noticeHours=48
- [x] GL-7-08 CORS/`APP_PUBLIC_URL` permiten operar en vercel.app hasta martes — vars set a `https://academia-prod.vercel.app` (+ CORS con canónico). **Martes:** volver canónico en T4
- [x] GL-7-09 MANUAL class 1:1 en vercel.app — charge→payment→succeed→allocation **40/60** (15000 → 6000/9000); charge PAID
- [x] GL-7-10 MANUAL membresía en vercel.app — checkout→MANUAL succeed→subscription **ACTIVE** + `accessScope=FULL`; charge PAID

---

## Definition of Done — “listo para el martes”

Todo lo P0 de secciones 0–3, 4 (al menos GL-4-01/02 o riesgo aceptado), 5 (al menos un path QA), 7 (código+migrate+health vercel.app).

**Estado 2026-12-18 noche++:** código en `main` + QA/PROD smokes (registro, #75, reset API, IDOR, lapse, **MANUAL clase + membresía PROD**). **Sigue pendiente Ops:** Resend (GL-4) + (opcional) webhooks TEST / E2E PSP sandbox. DNS intacto.

Al abrir el martes solo debe faltar: DNS → TLS → webhooks LIVE canónicos → Resend canónico → ensayos LIVE.

---

## No marcar aquí (martes)

- Cambio DNS `spanish2go.online`
- Quitar A Bluehost
- Health canónico
- Webhooks LIVE a `spanish2go.online`
- Ensayos LIVE

→ `GO_LIVE_TUESDAY_RUNBOOK.md`
