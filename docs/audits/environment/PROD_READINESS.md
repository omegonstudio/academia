# PROD_READINESS — ¿Puede Academia operar en producción?

| Campo | Valor |
| --- | --- |
| Fecha | 2026-12-18 |
| Veredicto | **NOT READY** |
| Modo | Solo lectura |

---

## 1. Veredicto

**NOT READY** para operar con estudiantes, docentes, administración, pagos y clases reales bajo el producto go-live acordado.

Justificación (evidencia, no inferencia de “compila”):

1. El dominio canónico **`https://spanish2go.online` no sirve Academia** (DNS A `162.241.230.134` → WordPress Bluehost). Health canónico = 404 HTML. (**X**)
2. El corte de producto de la semana (**#74 registro**, **#75 deuda/cancelación**, cancel Charge UI) está en PR [#31](https://github.com/omegonstudio/academia/pull/31) **abierto** hacia `qa`; **no** está en `origin/main`. `/registro` = 404 en PROD Vercel. (**X**/**C**)
3. Migraciones `student_applications` + `finance_cancellation_notice` **no** pueden considerarse aplicadas en Neon PROD. (**C** + ausencia en `main`)
4. Resend, MP/Stripe LIVE, Meet/Zoom, `MEMBERSHIP_LAPSE_*` figuran **pendientes de operador** en checklist. (**D**); sin evidencia de smoke LIVE. (**N**)
5. Finanzas: varios FIN-P1 y FIN-P0-02 (dueAt) siguen abiertos; LIVE PSP **NO VERIFICADO**.

Fallback `https://academia-prod.vercel.app` tiene **health OK** (config+DB) — demuestra que el **proyecto Vercel+Neon PROD arranca**, no que el go-live de negocio esté cerrado.

---

## 2. Qué está listo

| Área | Evidencia |
| --- | --- |
| Runtime PROD Vercel + Neon | Health 200 `configuration: pass`, `database: pass` en `academia-prod.vercel.app` (**X**); checklist login SA/Director 2026-12-11 (**D**) |
| Arquitectura 3 tiers documentada | `DEPLOY-CHECKLIST.md`, `INFRASTRUCTURE.md` (**C**) |
| Auth/roles/ownership en código | Cookie session, permissions, AccessScope, password reset (**C**) |
| Academia live MVP en código | Cursos, grupos, clases, calendar, asistencia (**C**) |
| Ledger financiero + webhooks adapters | Charge/Payment/Allocation/Settlement/Submission; firma webhook (**C**/tests) |
| Membresía Nivel Plata (código) | Checkout + activate + lapse endpoint (**C**) |
| Separación Neon QA/PROD (documentada) | Checklist 2026-12 (**D**) |
| CI de calidad en merge | `.github/workflows/ci.yml` (**C**) |

---

## 3. Qué no está listo

| Área | Estado |
| --- | --- |
| DNS/TLS `spanish2go.online` → Vercel | **FAIL** (**X**) |
| Deploy go-live (#74/#75) en `main` | **NO** (PR a `qa` abierto) |
| Migraciones 2026-12-18 en Neon PROD | **Sin evidencia de apply** |
| Resend PROD | CFG operador |
| MP/Stripe LIVE + webhooks en URL canónica | CFG + bloqueado por DNS |
| Meet/Zoom PROD smoke | CFG |
| MEMBERSHIP_LAPSE cron secrets | CFG |
| E2E pagos reales | NO VERIFICADO |
| Backup drill / offsite verificado | PENDIENTE |
| Marketing | **OOS** (no bloquea por sí mismo) |

---

## 4. Bloqueantes PROD (P0)

| ID | Descripción | Dueño |
| --- | --- | --- |
| **ENV-P0-01** | `spanish2go.online` apunta a WordPress, no a `academia-prod` | Operador DNS |
| **ENV-P0-02** | Código go-live + migraciones no en `main`/Neon PROD | Dev (merge) + Ops (`db:deploy`) |
| **ENV-P0-03** | Webhooks/emails/`APP_PUBLIC_URL` canónicos no confiables hasta DNS | Operador + Dev config |
| **PAY-LIVE** (histórico) | Primer cobro real sin ensayo supervisado | Ops + Dev |
| **FIN-P0-*** residual | FIN-P0-02 dueAt; resto #75 solo tras deploy | Producto |

*(OPS-01 “deploy DO nunca ejecutado” de auditoría nov-2025 queda **recontextualizado**: Prod actual es Vercel; el riesgo vigente es DNS + go-live slice + LIVE providers.)*

---

## 5. Pendientes del operador (OPS)

1. DNS `spanish2go.online` → solo Vercel; quitar A Bluehost `162.241.230.134`.
2. Smoke `https://spanish2go.online/api/health` → pass/pass.
3. `NOTIFICATIONS_ENABLED` + `RESEND_*` PROD (y QA).
4. MP/Stripe LIVE + webhook secrets → URLs `spanish2go.online/api/finance/webhooks/*`.
5. Meet y/o Zoom credenciales API + smoke status/create.
6. `MEMBERSHIP_LAPSE_API_URL` + `MEMBERSHIP_LAPSE_CRON_SECRET` (Vercel + GitHub).
7. Tras merge a `main`: `npm run db:deploy` con `DATABASE_URL_UNPOOLED` PROD (migraciones 18-dic).
8. Ensayo supervisado: membresía + 1:1/privada + comprobante MANUAL.

---

## 6. Fuera de alcance (no bloquean Ready)

- Marketing Mailchimp/blog/campañas (**OOS**).
- Packs N clases.
- Auto-renovación membresía / payouts automáticos.
- LMS cobrado / native video / mobile / AI.

---

## 7. Condiciones para reclasificar

| Nuevo veredicto | Condiciones mínimas |
| --- | --- |
| **READY WITH CONDITIONS** | DNS canónico OK + go-live mergeado + migraciones aplicadas + Resend smoke + al menos un path de pago (MANUAL o un PSP) ensayado; Meet puede ser URL manual; FIN-P1 aceptados por negocio |
| **READY** | Anterior + MP **y** Stripe LIVE smoke + Meet/Zoom o política firmada de URL manual + lapse cron verde + backup drill documentado |

Hoy: **NOT READY**.

---

## 8. Relación con auditorías previas

| Documento | Uso |
| --- | --- |
| `PRODUCTION_READINESS_AUDIT.md` | Histórico; **AUTH-RESET** y **UI-MEMBER** obsoletos; OPS-01 DO desactualizado vs Vercel |
| `FINANCE_AUDIT.md` | Fuente FIN-*; Fase B parcialmente hecha en PR #31 |
| `GO_LIVE_MVP_WEEK.md` | Plan ops vigente; checkboxes DNS/Resend/PSP aún abiertos |

---

*Ver plan ordenado en `GO_LIVE_ACTION_PLAN.md`.*
