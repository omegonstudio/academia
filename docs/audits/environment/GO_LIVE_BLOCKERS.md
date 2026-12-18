# GO_LIVE_BLOCKERS — Bloqueantes, decisiones y riesgos

**Fecha:** 2026-12-18 · Solo lectura  
**Meta:** READY WITH CONDITIONS (post martes) → READY  
**DNS canónico:** bloqueado hasta **2026-12-22**

---

## 1. Bloqueantes P0 (reales)

| ID | Descripción | Entorno | Dueño | ¿Antes del martes? | Evidencia |
| --- | --- | --- | --- | --- | --- |
| **ENV-P0-01** | `spanish2go.online` → Bluehost WordPress, no Vercel | PROD | Ops | **No** (martes) | dig A `162.241.230.134`; health 404 HTML |
| **ENV-P0-02** | Go-live #74/#75 no en `qa`/`main`; migraciones 18-dic no en Neon hosted | QA/PROD | Dev+Ops | **Sí** (merge+migrate) | PR #31 OPEN; `/registro` 404 |
| **ENV-P0-03** | Webhooks/emails canónicos no confiables mientras DNS sea WP | PROD | Ops | Prep sí; **activar canónico martes** | ENV-P0-01 |
| **PAY-LIVE** | Sin ensayo PSP LIVE supervisado | PROD | Ops+Dev | Prep vars sí; ensayo **post-DNS** | Checklist |
| **CI-GAP** | PR #31 sin evidencia de job `ci.yml` (solo Vercel) | QA | Dev | **Sí** — correr CI antes de merge | `gh pr checks 31` |

Sin resolver ENV-P0-02 + CI-GAP **antes del martes**, el cutover DNS no alcanza Ready Conditions.

---

## 2. Decisiones de producto (NEEDS_DECISION)

### D1 — dueAt / cuándo bloquear acceso (GL-0-05 / FIN-P0-02)

| Opción | Implicación |
| --- | --- |
| **A (status quo #75)** | Sin `dueAt`. Gate: membresía OPEN oculta link; clases 1:1 max 1 OPEN y con 1 **sigue viendo**; no hay “vencido”. |
| **B** | Introducir `dueAt` y bloquear solo vencidos (requiere diseño+migración+código — **post** Conditions salvo urgencia). |

**Recomendación de plan:** aceptar **A** para READY WITH CONDITIONS el 22/12; fechar B en Fase 9 si negocio lo exige.  
**No implementar** en esta planificación.

### D2 — Deuda GROUP / matrícula OPEN (GL-0-06)

Evidencia código: Charges con `enrollmentId` (GROUP mensual) **no** son `isClassSessionCharge` ni `isPackageCharge` → **no** ocultan `meetingUrl` ni entran al tope 1:1.

| Opción | Implicación |
| --- | --- |
| **A** | Aceptar: matrícula GROUP OPEN no bloquea link de clase (periodos distintos / cobro distinto). |
| **B** | Extender gate a enrollment OPEN (cambio de código post-martes o hotfix si P0 negocio). |

**Recomendación:** validar con smoke GL-3-06 en QA; Producto elige A/B por escrito.

### D3 — Meet/Zoom vs URL manual (GL-6-01)

| Opción | Implicación |
| --- | --- |
| **A** | Conditions con **URL manual https** + Meet/Zoom “próximamente ops”. |
| **B** | Conditions exige al menos un proveedor API configured en PROD. |

### D4 — Marketing en PR #31

El PR incluye commit de marketing (Mailchimp/blog). **OOS** como requisito Ready.  
Decisión operativa: mergear el PR completo (más simple) vs cherry-pick solo go-live (más trabajo, menos superficie).  
Estado actual del PR: **ambos commits** incluidos. Plan asume merge completo + no activar Marketing como gate.

---

## 3. Riesgos de lanzamiento

| Riesgo | Severidad | Mitigación |
| --- | --- | --- |
| Merge a `qa` sin CI Actions | Alta | GL-1-02 obligatorio |
| Migraciones marketing+go-live juntas en Neon | Media | Snapshot antes de `db:deploy`; smoke registro/finance |
| Webhook LIVE registrado al WP por error | Crítica | Runbook: T5 solo tras T3.1 health Academia |
| `succeedPayment` rechaza Charge CANCELLED pero PSP ya cobró | Media | GL-3-05 + conciliación manual; no auto-refund MVP |
| `APP_PUBLIC_URL` sigue en vercel.app tras DNS | Media | T4.1 en runbook martes |
| Lapse cron apunta a host viejo | Baja | T4.6 |
| Expectativa “cualquier OPEN bloquea clase” ≠ #75 | Alta (soporte) | Comunicar D1/D2 a staff |
| Contaminación QA/PROD secrets | Alta | GL-0-03; nunca copiar `AUTH_SECRET`/DB |

### Webhook tardío vs cancel (evidencia)

`succeedPayment` exige `charge.status === 'OPEN'`. Si el cargo se anuló (`CANCELLED`), un webhook tardío **no** debe marcar PAID.  
Riesgo residual: dinero capturado en PSP sin Charge OPEN → proceso manual (FIN-P1-05).

---

## 4. Qué está listo (no reabrir)

| Ítem | Evidencia |
| --- | --- |
| Auth + reset password + invites | Código + ROUTE-MAP |
| Ledger Charge/Payment/Allocation/Submission | Tests + FINANCE_AUDIT |
| Política #75 en código (PR) | `student-class-debt.ts`, DECISIONS #75 |
| cancelCharge HTTP/UI | PR #31 |
| Health QA + PROD vercel.app | Smoke 2026-12-18 |
| Separación proyectos Vercel/Neon | Checklist documentada |

---

## 5. Qué falta (resumen)

| Antes del martes | Martes | Post |
| --- | --- | --- |
| Merge #31 + CI | DNS→Vercel | TTL booking |
| Migrate QA/PROD | TLS + health canónico | GROUP cron |
| Smoke registro/#75 | Webhooks LIVE | dueAt si D1=B |
| Resend QA (+ prep PROD) | Resend PROD smoke | Conciliación |
| PSP TEST QA | Ensayos LIVE | CSP/Sentry |
| Promote main + vercel.app | — | Marketing release OOS |

---

## 6. Orden recomendado (sin DNS temprano)

1. Decisiones D1–D3 (Producto, 30–60 min).  
2. CI + merge PR #31 → QA + migrate + smokes.  
3. Resend QA + pagos TEST.  
4. Sign-off → `main` + migrate PROD + smoke vercel.app.  
5. **Parar DNS hasta martes.**  
6. Martes: runbook T0→T7.  
7. Declarar Conditions / abrir Fase 9.

---

## 7. Criterio objetivo READY WITH CONDITIONS

Ver lista cerrada en `GO_LIVE_EXECUTION_PLAN.md` §Criterios.  
Bloqueante duro post-martes si falla: health canónico, o cero paths de cobro, o go-live no migrado.

---

*No modifica código. Actualiza solo planificación. Cruza con `GO_LIVE_PRE_TUESDAY_CHECKLIST.md` y `GO_LIVE_TUESDAY_RUNBOOK.md`.*
