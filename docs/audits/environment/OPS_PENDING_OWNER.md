# Acciones pendientes — dueño Ops / Producto (tú)

**Actualizado:** 2026-12-18 (P2 prep)  
**Contexto:** código go-live en `main`; Neon QA+PROD migrados; smokes OK; P2 guía + `API_PUBLIC_URL` en PROD.  
**Prohibido hasta martes 22/12:** cambiar DNS/TLS de `spanish2go.online`.

Este archivo es el listado **accionable por operador**. El detalle de runbook martes está en `GO_LIVE_TUESDAY_RUNBOOK.md`.

---

## P0 — Antes del martes (bloquean Conditions / inbox)

| # | Acción | Dónde | Criterio de hecho | Notas |
| --- | --- | --- | --- | --- |
| **1** | Crear/obtener API key Resend + FROM verificado | Resend (QA y PROD) | Keys en mano; dominio/sender verificado | Sin esto no hay invite/reset en inbox |
| **2** | Cablear Resend en Vercel QA (`academia`) | Vercel → Production (tier QA) | `NOTIFICATIONS_ENABLED=true`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`; `GET /api/notifications/email-status` → `{enabled:true, configured:true}` | Host: `spanish2go.omegon.com.ar` |
| **3** | Cablear Resend en Vercel PROD (`academia-prod`) | Vercel → Production | Idem; `email-status` configured | `APP_PUBLIC_URL` hoy = `https://academia-prod.vercel.app` (hasta T4 martes) |
| **4** | Smoke inbox real | Buzón tuyo / Director | Invite o reset llega al correo | Alta alumno sin password **o** forgot password |
| **5** | (Opcional pero recomendado) Registrar webhooks **TEST** MP/Stripe → QA + replay idempotente | Dashboards MP/Stripe TEST | Delivery 2xx; 2º event `duplicate:true` | URLs: `https://spanish2go.omegon.com.ar/api/finance/webhooks/mercado-pago` y `…/stripe`. Vars TEST ya en Vercel QA (`Encrypted` — Dev no puede firmar sin key legible) |

---

## P1 — Martes 22/12 (cutover canónico) — solo ese día

| # | Acción | Criterio | Rollback |
| --- | --- | --- | --- |
| **6** | T0 go/no-go del runbook | Health vercel.app OK; migrate ya hecho | No tocar DNS si falla |
| **7** | DNS: quitar A Bluehost `162.241.230.134`; apuntar solo a Vercel | `dig` ya no es WP; health canónico Academia | Reponer A Bluehost |
| **8** | TLS / dominio Verified en `academia-prod` | HTTPS OK en `spanish2go.online` | Tráfico en vercel.app |
| **9** | Actualizar `APP_PUBLIC_URL` / `NEXT_PUBLIC_APP_URL` / `CORS` / `API_PUBLIC_URL` al canónico | Redeploy Ready; login canónico | Volver a vercel.app |
| **10** | Webhooks **LIVE** MP/Stripe → `spanish2go.online/api/finance/webhooks/*` | Solo **después** de health canónico Academia | No registrar nunca al host WP |
| **11** | Ensayo supervisado: membresía + 1:1/privada + MANUAL | Cobros/estados correctos | Conciliación manual |

Seguir orden exacto: `GO_LIVE_TUESDAY_RUNBOOK.md` (T0→T7).

---

## P2 — Prep PROD útil (puede hacerse ya o justo post-DNS)

Guía detallada: [`P2_PROD_PREP.md`](./P2_PROD_PREP.md).

| # | Acción | Criterio | Estado |
| --- | --- | --- | --- |
| **12** | Preparar secrets LIVE MP/Stripe en `academia-prod` (**live**, no `sk_test_`) | Vars en Vercel Production; **sin** webhooks canónicos hasta #10 | **Checklist lista** — PROD hoy **sin** PSP (correcto). Falta que cargues `sk_live_` / MP prod + webhook secrets + redeploy. `API_PUBLIC_URL` ya = vercel.app |
| **13** | ~~Cablear lapse~~ → **HECHO** + dry-run OK (`lapsed:0`). **Martes T4.6:** `MEMBERSHIP_LAPSE_API_URL` → canónico | Solo actualizar URL GitHub secret post-DNS | **HECHO** (salvo T4.6) |
| **14** | Snapshot Neon PROD fresco &lt;24h antes del cutover | Existe en panel Neon (`small-bread-02246414`) | **Pendiente Ops** (panel; sin `NEON_API_KEY` en Dev) |
| **15** | Política Meet | URL manual OK | **HECHO** (D3) |

---

## P3 — Post go-live / no bloquean martes

| # | Acción |
| --- | --- |
| **16** | Backup restore drill documentado (Neon) |
| **17** | Sentry/alerting prod |
| **18** | Conciliación webhook tardío vs Charge CANCELLED (proceso manual) |
| **19** | Producto Fase 9: dueAt / TTL booking / GROUP cron si negocio lo pide |

---

## Ya hecho (no reabrir)

- Merge go-live → `qa` (#31) y `main` (#32)
- Neon QA + PROD `db:deploy` (incl. `student_applications`, cancellation notice)
- Smokes QA #74/#75 + auth multi-rol + IDOR + reset password API (forgot/reset/change; mail Resend pendiente)
- Smokes PROD vercel.app: health, login SA/Director, registro apply/approve, finance settings, IDOR
- MEMBERSHIP_LAPSE cron en PROD vercel.app + dry-run GitHub Actions `lapsed:0`
- PROD forgot anti-enum 200/200 (mail no entregado sin Resend)
- PROD MANUAL: clase 1:1 succeed + allocation 40/60; membresía checkout→ACTIVE/FULL
- PSP TEST keys en Vercel QA; **no** dejar `sk_test_` en PROD (rompe boot)
- Decisiones: #75 sin dueAt; GROUP OPEN no gatea meetingUrl; Meet URL manual OK
- DNS **intacto** hasta martes

---

## Anti-patrones (no hacer)

1. Meter `sk_test_` / sandbox MP en `academia-prod` con `ACADEMIA_ENV=production`.
2. Registrar webhooks LIVE mientras `spanish2go.online` sea WordPress.
3. Cambiar DNS antes de T0 del runbook.
4. Copiar `AUTH_SECRET` / DB URLs entre QA y PROD.
