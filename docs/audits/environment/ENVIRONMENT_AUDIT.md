# ENVIRONMENT_AUDIT — Academia (DEV + QA + PROD)

> **Update 2026-12-18 noche+:** el cuerpo abajo es snapshot histórico de la mañana (varios ítems ya cerrados).  
> Estado vigente: go-live en `main`, Neon QA+PROD migrados, smokes vercel.app (registro/IDOR/reset/lapse/**MANUAL clase+membresía**) OK, DNS canónico **sigue** WP (freeze martes), Resend **sigue** Ops.  
> Veredicto actual → [`PROD_READINESS.md`](./PROD_READINESS.md) · Acciones Ops → [`OPS_PENDING_OWNER.md`](./OPS_PENDING_OWNER.md).

| Campo | Valor |
| --- | --- |
| Fecha | 2026-12-18 (snapshot mañana; ver banner update) |
| Modo | Snapshot histórico **solo lectura** de la mañana |
| Repo | `omegonstudio/academia` |
| Rama de evidencia de producto go-live (mañana) | PR [#31](https://github.com/omegonstudio/academia/pull/31) → luego mergeado; promote [#32](https://github.com/omegonstudio/academia/pull/32) → `main` |
| Docs base | `docs/DEPLOY-CHECKLIST.md`, `docs/GO_LIVE_MVP_WEEK.md`, `docs/INFRASTRUCTURE.md`, `docs/BACKUP-RESTORE.md`, `docs/audits/PRODUCTION_READINESS_AUDIT.md` (parcialmente **obsoleto**), `docs/audits/FINANCE_AUDIT.md` |

### Tipos de evidencia

| Código | Significado |
| --- | --- |
| **C** | Evidencia de código / docs en repo |
| **X** | Evidencia de ejecución HTTP/DNS externa (esta sesión) |
| **D** | Evidencia documental de operador (checklist marcado; no revalidado en panel Vercel/Neon) |
| **N** | Sin acceso — no afirmable |

---

## 1. Resumen ejecutivo

Academia tiene un **MVP de producto amplio en código** (auth, academia live, finanzas ledger, membresía, Meet/Zoom adapters, notificaciones Resend opcionales, LMS gratis) y una **arquitectura de tres tiers** documentada (Compose local / Vercel `academia`+Neon QA / Vercel `academia-prod`+Neon PROD).

**PROD no está listo para operar con alumnos, docentes, pagos y clases reales** bajo el dominio canónico y el corte go-live de esta semana:

1. **DNS canónico PROD roto:** `spanish2go.online` resuelve a Bluehost (`162.241.230.134`) y sirve WordPress, no Academia (**X**).
2. **Corte go-live (#74/#75) no está en `qa` ni `main`:** `/registro` → **404** en QA y PROD Vercel (**X**); migraciones `20261218180000_student_applications` y `20261218190000_finance_cancellation_notice` existen en repo pero **no hay evidencia** de `db:deploy` en Neon QA/PROD (**N**).
3. **Integraciones LIVE / Resend / Meet / lapse:** checklist marca pendientes de operador (**D**); no verificables sin secretos (**N**).
4. **Finanzas:** política de acceso/cancelación (#75) en PR; live PSP y varios FIN-P1 abiertos — ver §8 e integración con `FINANCE_AUDIT.md`.

**QA** (fallback `academia-sigma-virid.vercel.app` y dominio `spanish2go.omegon.com.ar`) responde health OK (**X**) y es usable para humo de lo **ya desplegado**, sin el paquete go-live pendiente de merge.

**Veredicto PROD:** **NOT READY** (detalle en `PROD_READINESS.md`).

---

## 2. Arquitectura e infraestructura

### Objetivo documentado (**C** — `DEPLOY-CHECKLIST.md`, `INFRASTRUCTURE.md`)

| Entorno | App | DB | Rama | `ACADEMIA_ENV` |
| --- | --- | --- | --- | --- |
| DEV | Docker Compose | PostgreSQL local | `dev` / features | `local` |
| QA | Vercel project `academia` | Neon QA | `qa` | `qa` |
| PROD | Vercel project `academia-prod` | Neon PROD | `main` | `production` |

Flujo: `feature/* → dev → qa → main`.

### Health público (**X**, 2026-12-18)

| URL | HTTP | Body relevante |
| --- | --- | --- |
| `https://academia-sigma-virid.vercel.app/api/health` | 200 | `configuration: pass`, `database: pass` |
| `https://spanish2go.omegon.com.ar/api/health` | 200 | idem |
| `https://academia-prod.vercel.app/api/health` | 200 | idem |
| `https://spanish2go.online/api/health` | **404** HTML WordPress | **No es Academia** |

Nota: `health.environment` expone `NODE_ENV` (`production` en QA y PROD hosted), **no** `ACADEMIA_ENV` (**C** — `create-runtime-app.ts`). No se puede distinguir tier de negocio solo con health.

### DNS (**X**)

| Host | Resolución observada |
| --- | --- |
| `spanish2go.omegon.com.ar` | CNAME → `*.vercel-dns-017.com` (Vercel) — coherente con health OK |
| `spanish2go.online` | **A `162.241.230.134`** (Bluehost documentado en checklist) — WordPress |
| `www.spanish2go.online` | A → IPs distintas (CDN/hosting legacy) |

**Hallazgo ENV-P0-01 (OPS):** dominio PROD canónico no apunta a Vercel → usuarios/webhooks/emails con `APP_PUBLIC_URL=https://spanish2go.online` fallarían o irían al sitio equivocado.

---

## 3. Separación de entornos y contaminación cruzada

### Controles en código (**C**)

- `ACADEMIA_ENV` independiente de `NODE_ENV` (`env.ts`).
- En `ACADEMIA_ENV=production`, rechazo de claves TEST/sandbox MP/Stripe.
- `AUTH_SECRET` distinto por tier (documentado; **N** valores).
- Neon QA ≠ Neon PROD (checklist **D**, 2026-12-11).
- Webhooks paths idénticos por path; la separación depende de la **URL base** del tier.

### Riesgos / no verificables sin panel (**N**)

| Escenario | Estado |
| --- | --- |
| QA usa `DATABASE_URL` de PROD | **N** — no se leyeron env Vercel |
| PROD usa DB QA | **N** |
| QA con claves LIVE | **N**; código permite test en `ACADEMIA_ENV=qa` |
| PROD con claves test | Código **rechaza** si `ACADEMIA_ENV=production` (**C**); presencia real **N** |
| Webhooks al host incorrecto | Riesgo alto mientras `spanish2go.online` ≠ Vercel (**X**) |
| Cookies entre dominios | Dominios distintos → bajo riesgo cruzado QA↔PROD; PROD canónico incorrecto diluye confianza |
| Emails QA a destinatarios reales | Depende Resend FROM/API (**N**); go-live pide sender DEV en QA (**D**) |
| Lapse cron toca otro entorno | Secrets `MEMBERSHIP_LAPSE_API_URL` (**N**); workflow skipea si ausentes (**C**) |

**Hallazgo ENV-P1-01:** health no reporta `ACADEMIA_ENV` → operador no puede smoke-tier desde fuera.

---

## 4. Variables de entorno (inventario)

Fuente canónica: `.env.example`, `apps/api/src/config/env.ts`, `docs/INFRASTRUCTURE.md`, Compose, workflows. **Sin valores de secretos.**

### Obligatorias API

| Variable | DEV | QA | PROD | Notas |
| --- | --- | --- | --- | --- |
| `DATABASE_URL` | local | Neon QA pooled | Neon PROD pooled | Required boot |
| `DATABASE_URL_UNPOOLED` | opcional | Neon QA direct | Neon PROD direct | Migraciones; no en Zod schema |
| `AUTH_SECRET` | ≥32 | único QA | único PROD | Nunca compartir |
| `ACADEMIA_ENV` | `local` | `qa` | `production` | Docs **D** |
| `NODE_ENV` | development | production | production | Cookies Secure |
| `NEXT_PUBLIC_APP_URL` / `APP_PUBLIC_URL` | localhost | QA host | Prod host | |
| `CORS_ALLOWED_ORIGINS` | localhost | QA + vercel.app | Prod + vercel.app | |

### Pagos / webhooks

| Variable | DEV | QA | PROD |
| --- | --- | --- | --- |
| `MERCADOPAGO_ACCESS_TOKEN` | opcional stub/test | TEST | LIVE |
| `MERCADOPAGO_WEBHOOK_SECRET` | si token | si token | requerido con token en prod NODE |
| `STRIPE_SECRET_KEY` | opcional | TEST | LIVE |
| `STRIPE_WEBHOOK_SECRET` | si key | si key | requerido con key en prod NODE |
| `API_PUBLIC_URL` | opcional | origen QA | origen PROD |

### Notificaciones / Meet / Zoom / lapse

| Variable | Estado checklist |
| --- | --- |
| `NOTIFICATIONS_ENABLED`, `RESEND_*` | Pendiente operador QA+PROD (**D**) |
| `GOOGLE_MEET_*`, `ZOOM_*` | Pendiente smoke PROD (**D**) |
| `MEMBERSHIP_LAPSE_API_URL`, `MEMBERSHIP_LAPSE_CRON_SECRET` | **Cableado** PROD vercel.app + dry-run OK (**X** 2026-12-18); URL canónica = martes |

### Observación

- `JWT_SECRET` / `NEXTAUTH_SECRET`: **no aplican**; sesión propia `AUTH_SECRET` + cookie `academia_session` (**C**).
- Compose exige `S3_*` para levantar stack; API puede stubear materiales si vacío vía evaluateConfiguration.

---

## 5. Base de datos y migraciones

### Repo (**C**)

Últimas migraciones relevantes:

- `20261211190000_password_reset_token`
- `20261211200000_account_invitation_token`
- `20261212*` membresía / accessScope
- `20261218180000_student_applications`
- `20261218190000_finance_cancellation_notice`

### Hosted (**N** / inferencia)

| Entorno | Evidencia |
| --- | --- |
| DEV | Compose + `db:deploy` en CI integration (**C**) |
| Neon QA | Checklist: deploy histórico OK (**D** 2026-12); **migrations go-live no en `origin/qa`** → **casi seguro no aplicadas** |
| Neon PROD | Checklist: `db:deploy` 2026-12-11 + hotfix FinanceCurrency (**D**); go-live migrations **no en `main`** → **casi seguro no aplicadas** |

**Hallazgo ENV-P0-02 (OPS+DEV):** no afirmar StudentApplication / `classCancellationNoticeHours` en hosted hasta merge + `db:deploy` unpooled verificado.

### Backups (**C** / **D**)

- `docs/BACKUP-RESTORE.md` + `scripts/db-backup.sh` / `db-restore.sh`.
- Neon provider snapshots: documentados como aceptables MVP si verificados; **drill PROD offsite = PENDIENTE** (PRODUCTION_READINESS OPS-BACKUP).
- Materials/S3: fuera de `pg_dump`.

---

## 6. Autenticación y autorización

### Implementado en código (**C**) — corrige auditoría 2026-11

| Capacidad | Estado código |
| --- | --- |
| Login / logout / me | Cookie HttpOnly JWT; reload user DB |
| Roles SA/Director/Admin/Teacher/Student | `roles.ts` + `hasPermission` / `requireRole` |
| Password forgot/reset/change | `POST /auth/password/*`, UI `/recuperar-contrasena` |
| Invitaciones + resend | Account invitation + staff resend |
| AccessScope MEMBERSHIP_ONLY | Gate API + `AccessScopeGate` web |
| Ownership finanzas/clases | Scopes student/teacher/admin |

### Validación entornos

| | DEV | QA | PROD |
| --- | --- | --- | --- |
| Login | tests + Compose | Smoke login checklist **D** (2026-12) | Smoke en `academia-prod.vercel.app` **D** (2026-12-11); canónico **FALLANDO** (**X**) |

**AUTH-RESET** de PRODUCTION_READINESS está **obsoleto** (ahora implementado en repo).

---

## 7. Estudiantes y registro público (#74)

### Código en PR #31 (**C**), **no desplegado** en QA/PROD (**X** `/registro` = 404)

Flujo documentado:

1. `POST /public/student-applications` → `StudentApplication` PENDING  
2. Bandeja `/dashboard/students/applications`  
3. Approve → `createStudent` + invite + opcional teacher  
4. Reject → email best-effort  
5. Staff alta directa + reenviar invitación (ya en producto previo)

Riesgos a validar post-deploy: doble approve, duplicados email, rate-limit público.

---

## 8. Academia (cursos, grupos, clases, privadas, calendario)

| Dominio | Código | Tests | Hosted |
| --- | --- | --- | --- |
| Cursos / grupos / enroll | Implementado | Unit/integration | En ramas desplegadas |
| ClassSession CRUD + calendar | Implementado; TZ academia | Amplio | |
| Meet/Zoom XOR + manual URL | Adapters + status endpoints | Mocks | Credenciales **N** / checklist pendiente |
| Privadas AMP-06 | Booking + checkout | Dominio | Depende pagos |
| Gate meetingUrl por deuda (#75) | En PR | Domain tests | No en QA/PROD aún |

Cancelación clase → billing según `classCancellationNoticeHours` (#75) — solo en PR.

---

## 9. Finanzas (integración `FINANCE_AUDIT.md`)

No se re-audita el ledger desde cero. Estado actualizado respecto al plan Fase B/C del propio audit:

| ID | Tema | Estado 2026-12-18 |
| --- | --- | --- |
| FIN-P0-01 | Acceso clase vs deuda | **Hecho en código (#75)** — pendiente deploy |
| FIN-P0-02 | dueAt / overdue | **Abierto** |
| FIN-P0-03 | Cancel clase ↔ Charge | **Hecho en código (#75)** — pendiente deploy; unenroll política residual |
| FIN-P0-04 | Nombres admin | **Hecho (`studentName`)** — pendiente deploy |
| FIN-P1-01 | cancelCharge HTTP/UI | **Hecho** — pendiente deploy |
| FIN-P1-02…07 | Refund metrics, GROUP cron, recon, TTL booking, portal | **Abiertos** |
| PAY-LIVE | MP/Stripe reales | **PENDIENTE CONFIG / NO VERIFICADO** |

Ledger MVP: Charge/Payment/Allocation/Settlement/Submission/WebhookEvent — **implementado y testeado con mocks** (**C**).

---

## 10. Membresías

| Pieza | Estado |
| --- | --- |
| Planes, checkout, activate on SUCCEEDED | **C** implementado |
| AccessScope FULL / MEMBERSHIP_ONLY | **C** |
| Lapse cron GitHub | **C** workflow; secrets **D** pendiente |
| UI membership | Real (catalog + checkout) — PRODUCTION_READINESS UI-MEMBER **obsoleto** |
| Auto-renovación | **OOS / future** |

---

## 11. Liquidaciones docentes

- `TeacherSettlement` + UI crear/mark-paid en `/dashboard/finance` (**C**, go-live UX).
- Snapshot desacoplado de allocations (FIN-P2-03).
- Sin payout automático (producto).

---

## 12. Notificaciones

- In-app + Resend opcional (**C**).
- `GET /notifications/email-status` (**C**); requiere sesión — no smokeado autenticado (**N**).
- Tipos incluyen invite, reset, payment, class meeting, student application (**C**).
- Operador: cablear Resend QA+PROD (**D**).

---

## 13. Integraciones externas

| Integración | Código | QA | PROD |
| --- | --- | --- | --- |
| Mercado Pago | Adapter + webhook firma | TEST esperado **D** | LIVE pendiente **D**; URL canónica rota **X** |
| Stripe | Idem + boot exige webhook secret en prod NODE | TEST **D** | LIVE pendiente **D** |
| Resend | Opcional | Pendiente **D** | Pendiente **D** |
| Meet/Zoom | Status 401 sin auth (**X** endpoint existe) | Pendiente | Pendiente |
| Vercel | Dos proyectos | Health OK **X** | vercel.app OK; dominio no **X** |
| Neon | Separado **D** | Conectado (health DB pass) | Conectado (health DB pass) |

---

## 14. Seguridad

| Tema | Hallazgo |
| --- | --- |
| Authz backend | Patrón sólido (**C**) |
| Webhooks firma | Forzada en production NODE (**C**) |
| FIN-DTO STUDENT allocations | Remediado (**C**) |
| CSP | Ausente Next (P2 / INFRA-CSP histórico) |
| Rate limit | Forgot password + public applications (**C**) |
| Secrets en repo | CI secrets-hygiene (**C**) |
| Cross-env DB | **N** sin lectura Vercel |
| Dominio PROD hijacked a WP | **P0 OPS** (**X**) |

No se ejecutaron pruebas ofensivas.

---

## 15. Testing y CI/CD

| Pieza | Evidencia |
| --- | --- |
| CI PR/push `dev`/`main` | lint, typecheck, unit, integration PG, build, docker, secrets-hygiene (**C**) |
| E2E browser | No gate obligatorio |
| PSP live | No en CI |
| `production.yml` DO SSH | Legado / future — Prod actual es Vercel (**C**/**D**) |
| Gate QA → main | Proceso documental; PR #29 ya promovió slice entornos |

---

## 16. Marketing — OOS PROD

Mailchimp-lite / blog / campañas: **OUT OF SCOPE** para go-live PROD esta etapa (`GO_LIVE_MVP_WEEK.md`).  
Migraciones marketing existen en repo; no son bloqueantes de operación académica. No se recomienda activar como requisito de Ready.

---

## 17. Observabilidad

- Health configuración vs DB sin filtrar secretos (**C**).
- Logs estructurados (principio infra).
- `SENTRY_DSN` opcional — checklist pendiente.
- Sin evidencia de alertas operativas (**N**).

---

## 18. Hallazgos nuevos de esta auditoría (IDs)

| ID | Sev | Tema |
| --- | --- | --- |
| **ENV-P0-01** | P0 OPS | `spanish2go.online` → Bluehost/WordPress, no Vercel |
| **ENV-P0-02** | P0 | ~~Go-live + migraciones~~ → **CERRADO** (#32 + `db:deploy`) |
| **ENV-P0-03** | P0 OPS | Pagos/webhooks/emails canónicos PROD no confiables hasta DNS |
| **ENV-P1-01** | P1 | Health no expone `ACADEMIA_ENV` |
| **ENV-P1-02** | P1 OPS | Resend / PSP LIVE pendientes; Meet=manual; lapse cron **OK** vercel.app |
| **ENV-P1-03** | P1 | FIN-P0-02 / FIN-P1-02…07 abiertos |
| **ENV-P2-01** | P2 | CSP, backups drill, E2E, marketing OOS |

Conservar IDs FIN-* / OPS-* históricos donde sigan vigentes.

---

## 19. Limitaciones de esta auditoría

- Sin acceso a paneles Vercel/Neon/Resend/MP/Stripe/GitHub Environments.
- Sin login autenticado a QA/PROD (no se usaron credenciales).
- Sin inspección de `_prisma_migrations` en Neon.
- PRODUCTION_READINESS_AUDIT.md (2026-11) **no** es fuente de verdad para password reset ni membership UI.

---

*Fin ENVIRONMENT_AUDIT. Entregables hermanos: `ENVIRONMENT_MATRIX.md`, `PROD_READINESS.md`, `GO_LIVE_ACTION_PLAN.md`.*
