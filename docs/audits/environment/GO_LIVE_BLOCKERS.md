# GO_LIVE_BLOCKERS — Bloqueantes, decisiones y riesgos

**Fecha:** 2026-12-18 (update noche)  
**Meta:** READY WITH CONDITIONS (post martes) → READY  
**DNS canónico:** bloqueado hasta **2026-12-22**  
**Acciones Ops:** [`OPS_PENDING_OWNER.md`](./OPS_PENDING_OWNER.md)

---

## 1. Bloqueantes P0

| ID | Descripción | Entorno | Dueño | ¿Antes del martes? | Estado |
| --- | --- | --- | --- | --- | --- |
| **ENV-P0-01** | `spanish2go.online` → Bluehost WP | PROD | Ops | **No** (martes) | ABIERTO |
| **ENV-P0-02** | Go-live + migraciones hosted | QA/PROD | Dev+Ops | Sí | **CERRADO** (#31/#32 + `db:deploy`) |
| **ENV-P0-03** | Webhooks/emails canónicos | PROD | Ops | Prep sí; activar martes | ABIERTO (prep parcial) |
| **RESEND** | Sin API key / inbox | QA/PROD | Ops | **Sí** | ABIERTO |
| **PAY-LIVE** | Sin ensayo PSP LIVE | PROD | Ops+Dev | Post-DNS | ABIERTO |
| **CI-GAP** | PR sin CI | QA | Dev | Sí | **CERRADO** (CI PR #32 verde) |

Sin **RESEND** el martes sigue habiendo invite/reset por API pero **sin mail**. DNS sin RESEND/pago ensayado ⇒ Conditions incompletas.

---

## 2. Decisiones de producto — fijadas

| ID | Decisión | Implicación |
| --- | --- | --- |
| **D1** | #75 **sin** `dueAt` | Gate por OPEN; backlog dueAt = Fase 9 |
| **D2** | GROUP enrollment OPEN **no** gatea meetingUrl | Documentado; no hotfix |
| **D3** | Meet/Zoom = **URL manual** alcanza Conditions | API Meet/Zoom opcional |
| **D4** | Marketing mergeado OOS | No es gate Ready |

---

## 3. Riesgos de lanzamiento

| Riesgo | Severidad | Mitigación |
| --- | --- | --- |
| Webhook LIVE al WP | Crítica | Runbook: T5 solo tras health Academia canónico |
| `sk_test_` en PROD | Alta | Refuse boot; **nunca** poner test keys en `academia-prod` |
| `APP_PUBLIC_URL` queda en vercel.app tras DNS | Media | T4.1 runbook |
| Webhook tardío vs Charge CANCELLED | Media | succeedPayment exige OPEN; conciliación manual |
| Expectativa staff ≠ #75 | Alta (soporte) | Comunicar D1/D2 |
| Contaminación QA/PROD secrets | Alta | Nunca copiar AUTH_SECRET/DB |

---

## 4. Qué está listo (no reabrir)

| Ítem | Evidencia |
| --- | --- |
| Auth + invites + reset (código) | ROUTE-MAP / Stage 10 |
| #74/#75 en `main` + Neon QA/PROD | PR #32; `db:deploy` |
| Smokes QA debt/cancel/registro | Checklist pre-martes |
| Smokes PROD vercel.app | health/login/registro/approve/IDOR |
| Reset password API (sin mail) | QA forgot/reset/change |
| Lapse cron PROD | dry-run `lapsed:0` |
| MANUAL payment PROD | clase 1:1 + membresía ACTIVE/FULL + split 40/60 |
| PSP TEST Vercel QA | env + firma webhook (replay firmado = Ops Encrypted) |
| Health QA + PROD vercel.app | 2026-12-18 |

---

## 5. Qué falta (resumen)

| Antes del martes | Martes | Post |
| --- | --- | --- |
| **Resend** QA+PROD + inbox | DNS→Vercel | dueAt / TTL / GROUP cron |
| Webhooks TEST dashboards (opc.) | TLS + health canónico | Conciliación / Sentry |
| Prep LIVE vars (sin activar) | Webhooks LIVE + ensayos | Marketing release OOS |
| — | APP_PUBLIC canónico | Backup drill |

---

## 6. Criterio READY WITH CONDITIONS

DNS canónico Academia + Resend smoke + ≥1 path pago ensayado + Meet URL manual (o API) + go-live en `main`/Neon (**ya**).
