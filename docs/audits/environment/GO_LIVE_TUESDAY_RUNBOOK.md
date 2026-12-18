# GO_LIVE_TUESDAY_RUNBOOK — 22/12/2026

**Ventana:** martes 22 de diciembre de 2026 (horario a acordar Ops+Dev; recomendar mañana UTC−3 / CET).  
**Prerrequisito:** checklist pre-martes (`GO_LIVE_PRE_TUESDAY_CHECKLIST.md`) con P0 marcados.  
**NO ejecutar este runbook antes del martes.**  
**NO ejecutar items de este documento “por adelantado” contra el DNS actual (WordPress).**

Host canónico objetivo: `https://spanish2go.online`  
Fallback si falla DNS: `https://academia-prod.vercel.app` (ya validado en Fase 7)

---

## Roles en la ventana

| Rol | Persona | Responsabilidad |
| --- | --- | --- |
| Ops DNS | Operador | Registros DNS / registrar |
| Ops Vercel | Operador | Dominio, TLS, env |
| Ops PSP | Operador | MP/Stripe webhooks LIVE |
| Ops Email | Operador | Resend PROD |
| Dev | Ingeniería | Smoke app, finanzas, soporte rollback app |
| Producto | Director | Go / no-go ensayos pagos |

---

## T-0 — Go / no-go (5 min)

| # | Check | Criterio | Si falla |
| --- | --- | --- | --- |
| T0.1 | `main` tiene go-live + **migrate PROD** hecho | Fase 7: GL-7-05 done (`student_applications` existe; `/api/public/student-applications` ≠ 500) | **ABORT** — no tocar DNS |
| T0.2 | `academia-prod.vercel.app/api/health` pass/pass | JSON ok | **ABORT** |
| T0.3 | Snapshot Neon PROD &lt; 24h o fresco | Existe | Crear snapshot antes de seguir |
| T0.4 | Vars LIVE preparadas (no activas en dominio WP) | Lista Ops; **nunca** `sk_test_` en PROD (`ACADEMIA_ENV=production` refuse boot) | Completar prep; no DNS aún |
| T0.5 | `APP_PUBLIC_URL` aún en vercel.app OK hasta T4 | Invite/CORS operables en fallback | — |

**Handoff 2026-12-18 (P2):** migrate + smokes vercel.app OK; lapse OK; MANUAL clase/membresía OK; `API_PUBLIC_URL`=vercel.app; guía LIVE [`P2_PROD_PREP.md`](./P2_PROD_PREP.md). **Antes del martes Ops:** (1) Resend inbox P0, (2) snapshot Neon (#14), (3) cargar keys LIVE cuando las tengas (#12; sin webhooks canónicos). DNS **no** tocar.

---

## T-1 — DNS (Ops) — ENV-P0-01

| ID | Acción | Criterio de aceptación | Rollback |
| --- | --- | --- | --- |
| T1.1 | En Vercel `academia-prod`, confirmar dominio `spanish2go.online` attached | Panel muestra dominio | — |
| T1.2 | En DNS del registrador: **eliminar/reemplazar** A `162.241.230.134` (Bluehost) | `dig +short spanish2go.online` **ya no** es Bluehost | Reponer A Bluehost (vuelve WP; Academia solo por vercel.app) |
| T1.3 | Apuntar a Vercel según panel (A `76.76.21.21` y/o CNAME `cname.vercel-dns.com`) | Dig coincide con instrucción Vercel | Idem T1.2 |
| T1.4 | Esperar propagación (TTL); no forzar webhooks aún | Dig estable ≥2 resolvers | Esperar |

**Dependencia:** ninguna de código.  
**Prohibido:** dejar A Bluehost y A Vercel mezclados sin plan.

---

## T-2 — TLS + ownership (Ops)

| ID | Acción | Criterio | Rollback |
| --- | --- | --- | --- |
| T2.1 | Vercel Domain = Verified | Estado Verified | Revisar TXT si pide ownership |
| T2.2 | HTTPS sin error de certificado | Browser/curl OK | Mantener tráfico en vercel.app |

---

## T-3 — Health canónico (Ops+Dev)

| ID | Acción | Criterio | Rollback |
| --- | --- | --- | --- |
| T3.1 | `curl https://spanish2go.online/api/health` | HTTP 200; `configuration: pass`; `database: pass`; **no** HTML WordPress | Si WP: DNS mal — volver T1 |
| T3.2 | Abrir home Academia (no WP) | UI Academia | Idem |
| T3.3 | Login SA/Director en canónico | Cookie sesión | CORS/`APP_PUBLIC_URL` — ajustar env y redeploy si hace falta |

---

## T-4 — Config post-DNS (Ops)

| ID | Acción | Criterio | Notas |
| --- | --- | --- | --- |
| T4.1 | `APP_PUBLIC_URL` / `NEXT_PUBLIC_APP_URL` = `https://spanish2go.online` | Redeploy Ready | Evitar links invite al host viejo |
| T4.2 | `CORS_ALLOWED_ORIGINS` incluye canónico + vercel.app | Login OK ambos | |
| T4.3 | `API_PUBLIC_URL` = canónico (return/webhook base) | — | Crítico PSP |
| T4.4 | Resend FROM dominio Prod verificado | `email-status` configured | GL-4-06 |
| T4.5 | Smoke invite o reset a buzón real | Mail recibido | |
| T4.6 | Actualizar `MEMBERSHIP_LAPSE_API_URL` a canónico si antes era vercel.app | Workflow dispatch OK | |

---

## T-5 — Webhooks LIVE (Ops) — solo después de T3.1

| ID | Acción | Criterio | Rollback |
| --- | --- | --- | --- |
| T5.1 | MP LIVE webhook → `https://spanish2go.online/api/finance/webhooks/mercado-pago` | Dashboard MP acepta URL | Desactivar endpoint / apuntar temporal a vercel.app **solo si** ese host tiene mismos secrets |
| T5.2 | Stripe LIVE webhook → `…/finance/webhooks/stripe` + secret | Stripe CLI/dashboard delivery 2xx en ping | Idem |
| T5.3 | Confirmar secrets en Vercel Production = mismos whsec/token | Boot health pass | No loguear secrets |

**Nunca** registrar webhooks LIVE al A Bluehost.

---

## T-6 — Ensayos supervisados (Ops+Dev+Producto)

Montos mínimos. Un operador mira PSP + panel Academia.

| ID | Flujo | Criterio de aceptación | Abort si |
| --- | --- | --- | --- |
| T6.1 | Membresía checkout LIVE → webhook → ACTIVE + `accessScope=FULL` | Subscription ACTIVE | Payment PENDING eterno |
| T6.2 | Clase 1:1 o privada: cargo → pago → (si aplica) booking confirm | SUCCEEDED | Debt cap inesperado |
| T6.3 | Submission MANUAL + approve | SUCCEEDED + allocation si aplica | Approve sin cobro real sin checklist |
| T6.4 | Alumno ve `meetingUrl` según #75 | Política respetada | Gate ausente (migrate?) |

---

## T-7 — Cierre de ventana

| ID | Acción | Criterio |
| --- | --- | --- |
| T7.1 | Anotar hora DNS cutover + dig final | Bitácora ops |
| T7.2 | Declarar **READY WITH CONDITIONS** si criterios del Execution Plan se cumplen | Producto+Ops |
| T7.3 | Abrir tickets Fase 9 (TTL booking, GROUP cron, etc.) | Backlog |
| T7.4 | Marketing sigue OOS | No activar campañas como gate |

---

## Rollback resumido

| Síntoma | Acción |
| --- | --- |
| Canónico sigue WP | Revertir dig / corregir DNS; operar por vercel.app |
| Health canónico DB fail | No tocar DNS; diagnosticar Neon/env; tráfico a vercel.app |
| Webhooks 4xx/5xx | Pausar endpoint PSP; revisar secret/firma; reprocess idempotente |
| Migrate/app rotos (no debería en T-day si Fase 7 OK) | Instant Rollback Vercel; restore Neon solo con procedimiento `BACKUP-RESTORE.md` |

---

## Comunicación

- Avisar docentes/alumnos piloto: ventana corta; fallback vercel.app si hace falta.  
- No publicar Marketing como “lanzamiento web” si el sitio académico es el foco.

---

*Referencias: `GO_LIVE_EXECUTION_PLAN.md` Fase 8 · `DEPLOY-CHECKLIST.md` · `GO_LIVE_MVP_WEEK.md` · `PROD_READINESS.md`*
