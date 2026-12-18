# PROD_READINESS — ¿Puede Academia operar en producción?

| Campo | Valor |
| --- | --- |
| Fecha | 2026-12-18 (update noche) |
| Veredicto | **CONDITIONAL — vercel.app** / **NOT READY — canónico** |
| Modo | Seguimiento post pre-martes |

---

## 1. Veredicto

**Operable en fallback** `https://academia-prod.vercel.app` para validación y staff (código go-live + Neon migrado + login/registro smoke).

**NO READY para tráfico canónico** `https://spanish2go.online` hasta cutover DNS del **martes 22/12/2026** (sigue WordPress Bluehost).

**Conditions de negocio aún incompletas** sin Resend inbox. Ensayo de pago **MANUAL** (clase + membresía) ya OK en vercel.app; PSP LIVE/sandbox E2E sigue Ops.

Justificación actualizada:

1. DNS canónico **sigue FAIL** (A → Bluehost WP). (**X** — sin cambio intencional)
2. Go-live #74/#75 **en `main`** (PR #32) + migraciones Neon PROD aplicadas. (**X**/CLI)
3. Health + login SA/Director + `/registro` apply/approve OK en vercel.app. (**X**)
4. Resend **no cableado** (`email-status` enabled/configured false). (**X**)
5. MP/Stripe LIVE + webhooks canónicos: prep OK; activación **post-DNS**. TEST en QA cableado. (**D**/X)
6. Meet: política **URL manual** aceptada para Conditions.

---

## 2. Qué está listo

| Área | Evidencia |
| --- | --- |
| Runtime PROD Vercel + Neon | Health pass/pass vercel.app (**X**) |
| Código go-live en `main` | PR #32 mergeado (**X**) |
| Migraciones 18-dic Neon PROD | `db:deploy` 4 migraciones (**X**) |
| Registro / applications PROD | apply 201 + approve 200 (**X**) |
| Auth SA/Director PROD | login 200 post-bootstrap smoke (**X**) |
| IDOR student PROD vercel.app | own 200 / other 403 (**X**) |
| Reset password API (QA) | forgot/reset/change; mail Resend pendiente (**X**) |
| Finance settings PROD | noticeHours=48 (**X**) |
| QA smokes #74/#75 | bitácora checklist (**X**) |
| PSP TEST en Vercel QA | vars + webhook signature check (**X**) |
| Lapse cron PROD | GitHub Action dry-run OK (**X**) |
| MANUAL clase 1:1 + allocation 40/60 PROD | succeed + PAID (**X**) |
| MANUAL membresía → ACTIVE/FULL PROD | checkout + succeed (**X**) |
| Arquitectura / CI / ledger / membresía código | (**C**/tests) |

---

## 3. Qué no está listo

| Área | Estado |
| --- | --- |
| DNS/TLS `spanish2go.online` → Vercel | **FAIL** hasta martes |
| Resend QA/PROD + smoke inbox | CFG operador |
| MP/Stripe LIVE + webhooks canónicos | CFG + bloqueado por DNS |
| Ensayo pago MANUAL PROD | **HECHO** (clase + membresía vercel.app) |
| Ensayo pago PSP LIVE | PENDIENTE (post-DNS) |
| MEMBERSHIP_LAPSE cron secrets | **HECHO** (vercel.app + dry-run `lapsed:0`; URL canónica = martes T4.6) |
| Meet/Zoom API PROD | Opcional (URL manual OK) |
| Backup restore drill | PENDIENTE |

---

## 4. Bloqueantes

| ID | Descripción | Dueño | Estado |
| --- | --- | --- | --- |
| **ENV-P0-01** | Canónico → WordPress | Ops DNS | Abierto → **martes** |
| **ENV-P0-02** | Go-live + migrate | Dev+Ops | **CERRADO** |
| **ENV-P0-03** | Webhooks/emails canónicos | Ops | Prep sí; activar martes |
| **RESEND** | Inbox real | Ops | **Abierto — P0 pre-martes** |
| **PAY-LIVE** | Ensayo cobro real | Ops+Dev | Post-DNS |

Lista accionable: [`OPS_PENDING_OWNER.md`](./OPS_PENDING_OWNER.md).

---

## 5. Condiciones para reclasificar

| Nuevo veredicto | Condiciones mínimas |
| --- | --- |
| **READY WITH CONDITIONS** | DNS canónico OK + Resend smoke + ≥1 path pago (MANUAL o un PSP) ensayado; Meet URL manual OK |
| **READY** | Anterior + MP **y** Stripe LIVE smoke + lapse cron verde + backup drill |

Hoy: **CONDITIONAL (vercel.app)** / **NOT READY (canónico + Conditions completas)**.

---

*Plan: `GO_LIVE_ACTION_PLAN.md` · Runbook martes: `GO_LIVE_TUESDAY_RUNBOOK.md` · Acciones tuyas: `OPS_PENDING_OWNER.md`.*
