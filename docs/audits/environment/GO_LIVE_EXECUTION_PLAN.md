# GO_LIVE_EXECUTION_PLAN — Academia

| Campo | Valor |
| --- | --- |
| Fecha del plan | 2026-12-18 |
| Dominio canónico PROD | `https://spanish2go.online` — **cambio DNS reservado al martes 22/12/2026** |
| Meta intermedia | **READY WITH CONDITIONS** |
| Meta final | **READY** |
| Modo | Planificación / documentación — **no** ejecuta merges, deploys, migraciones ni DNS |
| Evidencia base | `ENVIRONMENT_*`, `PROD_READINESS`, `GO_LIVE_ACTION_PLAN`, PR [#31](https://github.com/omegonstudio/academia/pull/31), `origin/qa`=`06881e0`, `origin/main`=`08d7349` |

### Convención de estados

| Estado | Significado |
| --- | --- |
| DONE | Evidencia verificable en este plan |
| TODO | Pendiente ejecutable |
| BLOCKED | Bloqueado por dependencia |
| NEEDS_DECISION | Requiere Producto antes de implementar/aceptar |
| NOT_VERIFIED | Código/docs existen; no hay smoke en entorno |

### Responsables

| Rol | Alcance |
| --- | --- |
| **Dev** | Código, PRs, tests, smoke funcional con cuentas de prueba |
| **Ops** | Vercel, Neon, DNS, Resend, MP/Stripe, Meet/Zoom, GitHub secrets |
| **Producto** | Alcance, políticas de deuda/acceso, aceptación go-live |

---

## Estado real (snapshot 2026-12-18)

| Entorno | Estado | Evidencia |
| --- | --- | --- |
| **DEV** | Operable local/CI | Compose + workflows; go-live en rama feature |
| **QA** | Healthy app+DB; **sin** go-live desplegado | Health OK en `spanish2go.omegon.com.ar`; `/registro` 404; PR #31 no mergeado |
| **PROD** | App+DB OK en fallback; canónico **FAIL** | `academia-prod.vercel.app` health pass; `spanish2go.online` → WordPress Bluehost |

| Artefacto | Estado verificado |
| --- | --- |
| PR #31 → `qa` | **OPEN**, `MERGEABLE`, Vercel preview academia/academia-prod **SUCCESS** |
| CI GitHub Actions (`ci.yml`) en PR #31 | **NOT_VERIFIED** en checks del PR (solo aparecen status Vercel). Trigger CI documentado: PR/push `main`/`dev` — **riesgo**: merge a `qa` sin suite completa del workflow |
| Commits en PR | (1) marketing/AMP-06/blog (2) go-live #74/#75 |
| Migraciones en PR | Incluye marketing + privadas + `20261218180000_student_applications` + `20261218190000_finance_cancellation_notice` |
| Marketing | **OOS** como requisito Ready; **sí viaja en el mismo PR** (riesgo de superficie, no bloqueante de negocio) |

---

## FASE 0 — Congelar alcance

| ID | Pri | Entorno | Resp | Estado | Dependencia | Acción | Criterio de aceptación | Riesgo | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GL-0-01 | P0 | ALL | Producto | TODO | — | Confirmar Marketing **OOS** para Ready | Acta/checklist sin Marketing como gate | Scope creep | `GO_LIVE_MVP_WEEK.md` |
| GL-0-02 | P0 | ALL | Ops | TODO | — | Prohibir pagos LIVE no supervisados hasta martes+ensayo | Ningún cobro live accidental | Cargo real | Política equipo |
| GL-0-03 | P0 | ALL | Ops | TODO | — | Confirmar Neon QA ≠ Neon PROD en paneles | Screenshots/nota operador | Contaminación | `DEPLOY-CHECKLIST.md` (**D**) |
| GL-0-04 | P0 | ALL | Producto | TODO | — | Congelar features nuevas hasta post Ready Conditions | Solo fixes go-live | Retraso | Este plan |
| GL-0-05 | P1 | ALL | Producto | NEEDS_DECISION | — | Decisión **dueAt / bloqueo** (ver §Decisiones) | Decisión firmada en DECISIONS o aceptación explícita de política #75 actual | Acceso incorrecto | `student-class-debt.ts`, FIN-P0-02 |
| GL-0-06 | P1 | ALL | Producto | NEEDS_DECISION | — | Confirmar que deuda GROUP (`enrollmentId`) **no** entra al gate meetingUrl actual | Aceptar o pedir cambio post-martes | Alumno con matrícula OPEN sigue viendo clases | `isClassSessionCharge` / `isPackageCharge` |

**Antes del martes:** toda la Fase 0.  
**Martes:** ninguna tarea DNS aquí.

---

## FASE 1 — Cierre de código (PR #31)

| ID | Pri | Entorno | Resp | Estado | Dependencia | Acción | Criterio de aceptación | Riesgo | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GL-1-01 | P0 | DEV | Dev | TODO | — | Revisar diff PR #31 (go-live + marketing acoplado) | Review notes; sin secretos en diff | Merge grande (~15k+) | PR #31 files |
| GL-1-02 | P0 | DEV | Dev | TODO | — | Ejecutar/verificar CI completo (`ci.yml`: lint, typecheck, unit, integration, build) sobre el tip del PR | Suite verde o fallos triaged | Vercel ≠ CI | `.github/workflows/ci.yml`; checks PR solo Vercel |
| GL-1-03 | P0 | DEV | Dev | TODO | GL-1-02 | Confirmar tests go-live: `student-class-debt`, `finance.test` cancel, `student-applications` | Tests pasados | Regresión | Archivos `*.test.ts` en PR |
| GL-1-04 | P1 | DEV | Dev | TODO | GL-1-01 | Documentar que Marketing se mergea pero **no** se activa como requisito ops | Nota en PR/TODO | Confusión ops | OOS policy |
| GL-1-05 | P0 | QA | Dev | TODO | GL-1-02 | Merge PR #31 → `qa` (cuando Producto/Dev OK) | PR merged; `qa` incluye commits | Deploy roto | GitHub |
| GL-1-06 | P0 | QA | Ops | TODO | GL-1-05 | Verificar deploy Vercel project `academia` Ready | Deployment Ready | Preview ≠ Production branch | Vercel |

**No depende de DNS.**  
**No hacer:** merge a `main` en esta fase.

### Contenido go-live del PR (implementado en código, no en QA)

| Pieza | Decisión / ID |
| --- | --- |
| `/registro` + StudentApplication + bandeja | #74 |
| Gate meetingUrl + tope 1 clase OPEN + cancel billing 48h | #75 |
| `POST /finance/charges/:id/cancel` + UI Anular | FIN-P1-01 |
| `studentName` en cargos | FIN-P0-04 |
| Migraciones 18-dic applications + notice hours | Prisma |

---

## FASE 2 — Validación QA (funcional)

| ID | Pri | Entorno | Resp | Estado | Dependencia | Acción | Criterio de aceptación | Riesgo | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GL-2-01 | P0 | QA | Ops | TODO | GL-1-06 | Snapshot/backup Neon QA antes de migrate | Snapshot disponible | Migrate falla | Neon panel |
| GL-2-02 | P0 | QA | Ops | TODO | GL-2-01 | `db:deploy` con `DATABASE_URL_UNPOOLED` QA | Migraciones 18-dic (+ marketing/privadas del PR) applied | Drift | `DEPLOY-CHECKLIST.md` |
| GL-2-03 | P0 | QA | Dev | TODO | GL-2-02 | Smoke `/registro` 200 + submit application | Application PENDING en bandeja | 500 Zod/UUID | UI + API |
| GL-2-04 | P0 | QA | Dev | TODO | GL-2-03 | Approve (nivel+docente) → invite | Student creado; invite path | Doble approve | #74 |
| GL-2-05 | P0 | QA | Dev | TODO | GL-2-04 | Reject path + no re-approve | Estado REJECTED estable | Duplicados | API |
| GL-2-06 | P0 | QA | Dev | TODO | GL-1-06 | Login roles SA/Director/Admin/Teacher/Student | Sesión cookie OK | CORS/cookie | Auth |
| GL-2-07 | P1 | QA | Dev | TODO | GL-2-06 | Forgot/reset password | Mail o log según Resend | Sin Resend = solo API 200 anti-enum | `/recuperar-contrasena` |
| GL-2-08 | P0 | QA | Dev | TODO | GL-2-06 | Ownership: student A no ve B | 403 | IDOR | Tests + smoke |
| GL-2-09 | P1 | QA | Dev | TODO | GL-2-02 | Staff alta + reenviar invitación | UI funciona | — | Ficha student |

**Paralelo:** GL-2-06 puede empezar en cuanto deploy OK aunque migrate esté en curso solo si schema no rompe; preferir post GL-2-02.

---

## FASE 3 — Validación financiera (QA)

### Política implementada (#75) — evidencia código

| Regla | Comportamiento actual | Archivo |
| --- | --- | --- |
| Membresía/paquete OPEN (`subscriptionId`) | Oculta `meetingUrl` | `student-class-debt.ts` |
| Clases 1:1 OPEN (`classSessionId`, sin subscription) | Max 1 OPEN; con 1 **sigue viendo** link; 2ª deuda bloqueada en auto-charge/booking | idem + `auto-charge.ts` + `private-classes.ts` |
| `dueAt` | **No existe** | FIN-P0-02 |
| Charge GROUP/`enrollmentId` OPEN | **No** cuenta en gate meetingUrl ni tope 1:1 | `isClassSessionCharge` / `isPackageCharge` |
| Cancel clase con aviso ≥ noticeHours | `cancelCharge` si OPEN | `applyClassCancellationBilling` |
| `succeedPayment` | Exige Charge `OPEN` → webhook tardío sobre Charge `CANCELLED` **falla** | `payment-service.ts` L184–186 |

| ID | Pri | Entorno | Resp | Estado | Dependencia | Acción | Criterio de aceptación | Riesgo | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GL-3-01 | P0 | QA | Dev | TODO | GL-2-02 | Smoke: 0 deuda → ve URL; 1 clase OPEN → ve URL; 2ª booking/auto-charge bloqueada | Comportamiento #75 | Gate no desplegado | Tests domain + smoke |
| GL-3-02 | P0 | QA | Dev | TODO | GL-3-01 | Smoke: membership OPEN → no ve URL | Oculto | Confundir con AccessScope | #75 |
| GL-3-03 | P0 | QA | Dev | TODO | GL-2-02 | Cancel clase ≥48h → Charge CANCELLED; &lt;48h → OPEN | Billing correcto | Reloj/TZ | settings hours |
| GL-3-04 | P0 | QA | Dev | TODO | GL-2-02 | UI Anular cargo OPEN | Status CANCELLED | Payment PENDING bloquea | FIN-P1-01 |
| GL-3-05 | P0 | QA | Dev | TODO | GL-3-04 | Intentar succeed/webhook sobre Charge CANCELLED | Error / no PAID | Dinero huérfano en PSP | `succeedPayment` |
| GL-3-06 | P1 | QA | Dev | TODO | GL-2-02 | Caso GROUP: alumno con Charge enrollment OPEN + clase group — **documentar** si ve meetingUrl (hoy sí) | Resultado + decisión Producto GL-0-06 | Bloqueo incorrecto o fuga | Smoke |
| GL-3-07 | P1 | QA | Dev | NOT_VERIFIED | — | Ledger smoke: charge→payment MANUAL→succeed→allocation | Allocation frozen | — | finance tests |
| GL-3-08 | P1 | ALL | Producto | NEEDS_DECISION | GL-0-05 | ¿Ready Conditions acepta sin `dueAt`? | Sí/No en DECISIONS | Retrabajo | FIN-P0-02 |

**No reescribir ledger.**  
**No activar LIVE.**

---

## FASE 4 — Emails

| ID | Pri | Entorno | Resp | Estado | Dependencia | Acción | Criterio de aceptación | Riesgo | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GL-4-01 | P0 | QA | Ops | TODO | — | Set `NOTIFICATIONS_ENABLED` + `RESEND_*` + `APP_PUBLIC_URL` QA | `GET /notifications/email-status` → enabled+configured | Mails a prod sender | Settings UI |
| GL-4-02 | P0 | QA | Ops+Dev | TODO | GL-4-01, GL-2-04 | Smoke invite inbox | Mail recibido | Spam | ACCOUNT_ACTIVATION_INVITED |
| GL-4-03 | P1 | QA | Ops+Dev | TODO | GL-4-01 | Smoke password reset mail | Mail recibido | — | PASSWORD_RESET_REQUESTED |
| GL-4-04 | P1 | QA | Ops+Dev | TODO | GL-4-01 | Smoke payment / application staff notify | Mail o in-app | — | notification types |
| GL-4-05 | P1 | PROD | Ops | TODO | — | **Preparar** (no smoke canónico) vars Resend PROD en Vercel; FROM dominio Prod | Vars listadas; **no** requerir spanish2go.online aún | Enviar con FROM incorrecto | Checklist |
| GL-4-06 | P0 | PROD | Ops | BLOCKED | Martes A1 DNS | Smoke Resend PROD post-DNS | Inbox real | — | Martes runbook |

**Antes del martes:** GL-4-01…05.  
**Martes:** GL-4-06.

---

## FASE 5 — Pagos

### QA (antes del martes)

| ID | Pri | Entorno | Resp | Estado | Dependencia | Acción | Criterio de aceptación | Riesgo | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GL-5-01 | P0 | QA | Ops | TODO | — | MP TEST + Stripe TEST + webhook secrets → URLs QA | Checkout sandbox | Clave LIVE en QA | `ACADEMIA_ENV=qa` |
| GL-5-02 | P0 | QA | Dev+Ops | TODO | GL-5-01, GL-2-02 | Membresía checkout → webhook → ACTIVE + FULL | accessScope FULL | Webhook mal URL | membership |
| GL-5-03 | P0 | QA | Dev+Ops | TODO | GL-5-01 | 1:1 / privada AMP-06 pago | Payment SUCCEEDED / booking confirm | Debt cap | AMP-06 |
| GL-5-04 | P0 | QA | Dev | TODO | GL-2-02 | Submission MANUAL → approve → SUCCEEDED | Ledger OK | Approve sin dinero | submissions |
| GL-5-05 | P1 | QA | Dev | TODO | GL-5-02 | Idempotencia webhook replay | Sin doble allocation | — | WebhookEvent |

### PROD (preparación pre-martes / activación martes)

| ID | Pri | Entorno | Resp | Estado | Dependencia | Acción | Criterio de aceptación | Riesgo | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GL-5-06 | P0 | PROD | Ops | TODO | — | Preparar vars LIVE en Vercel **sin** registrar webhooks al dominio WP | Vars ready; webhooks **no** apuntan a Bluehost | Confirmaciones al WP | ENV-P0-01 |
| GL-5-07 | P0 | PROD | Ops | BLOCKED | Martes DNS | Registrar webhooks LIVE → `spanish2go.online/api/finance/webhooks/*` | Dashboard PSP OK | Eventos perdidos | Runbook martes |
| GL-5-08 | P0 | PROD | Ops+Dev | BLOCKED | GL-5-07, GL-7-* | Ensayo supervisado membresía + 1:1 + MANUAL | Tres paths OK | Cargo real | PROD_READINESS |

**Prohibido antes del martes:** webhooks LIVE al dominio canónico actual (WordPress).

---

## FASE 6 — Clases Meet/Zoom + membership lapse

| ID | Pri | Entorno | Resp | Estado | Dependencia | Acción | Criterio de aceptación | Riesgo | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GL-6-01 | P1 | ALL | Producto | NEEDS_DECISION | — | ¿Ready Conditions exige Meet/Zoom API o basta URL manual? | Decisión escrita | Retraso ops | GO_LIVE_MVP_WEEK |
| GL-6-02 | P1 | QA | Ops | TODO | GL-6-01 | Si API: cablear Meet/Zoom test; smoke status | `configured: true` (auth) | Credenciales | status endpoints |
| GL-6-03 | P1 | QA | Dev | TODO | GL-2-02 | Smoke URL manual https en clase | Alumno ve link (con gate deuda) | — | classes |
| GL-6-04 | P1 | PROD | Ops | TODO | GL-6-01 | Preparar credenciales PROD Meet/Zoom **o** documentar URL manual | Creds o política | — | Vercel |
| GL-6-05 | P1 | PROD | Ops | TODO | — | Preparar `MEMBERSHIP_LAPSE_API_URL` + cron secret (apuntar a `academia-prod.vercel.app` hasta martes si hace falta) | Secrets set; workflow no skip | Lapse a host wrong | `membership-lapse.yml` |
| GL-6-06 | P1 | PROD | Ops | TODO | GL-6-05 | Dry-run lapse (manual workflow_dispatch) contra fallback URL | 200 / no-op seguro | Lapse masivo | GitHub Action |

**Obligatorio vs opcional:** URL manual alcanza Conditions si Producto acepta GL-6-01.

---

## FASE 7 — PROD sin cambio de dominio (antes del martes)

Usar **`https://academia-prod.vercel.app`** como host de validación.

| ID | Pri | Entorno | Resp | Estado | Dependencia | Acción | Criterio de aceptación | Riesgo | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GL-7-01 | P0 | QA | Producto | TODO | Fases 2–5 QA mínimas | Aprobación director: QA OK para promover | Sign-off | Promote temprano | Acta |
| GL-7-02 | P0 | PROD | Dev | TODO | GL-7-01 | PR `qa` → `main` + merge | `main` incluye go-live | CI main | GitHub |
| GL-7-03 | P0 | PROD | Ops | TODO | GL-7-02 | Verificar deploy `academia-prod` Ready | Deployment Ready | — | Vercel |
| GL-7-04 | P0 | PROD | Ops | TODO | GL-7-02 | Snapshot Neon PROD | Snapshot timestamp | Sin rollback | Neon |
| GL-7-05 | P0 | PROD | Ops | TODO | GL-7-04 | `db:deploy` unpooled PROD | Migraciones applied; app healthy | Migrate fail | Checklist 2026-12-11 pattern |
| GL-7-06 | P0 | PROD | Dev+Ops | TODO | GL-7-05 | Health + login SA/Director en **vercel.app** | pass/pass + cookie | — | X histórico |
| GL-7-07 | P0 | PROD | Dev | TODO | GL-7-05 | Smoke `/registro` + finance settings en vercel.app | 200; schema OK | CDN cache | — |
| GL-7-08 | P1 | PROD | Ops | TODO | GL-7-03 | Confirmar `APP_PUBLIC_URL` / CORS: mantener vercel.app usable; canónico se actualiza martes | Login en vercel.app OK | Links de email con host viejo | env |

**No cambiar DNS en Fase 7.**

---

## FASE 8 — Martes 22/12/2026 (solo plan; ver runbook)

Detalle operativo: `GO_LIVE_TUESDAY_RUNBOOK.md`.

| ID | Pri | Acción resumida | Resp | Bloqueado hasta |
| --- | --- | --- | --- | --- |
| GL-8-01 | P0 | DNS `spanish2go.online` → Vercel; quitar Bluehost | Ops | Martes |
| GL-8-02 | P0 | TLS + health canónico | Ops | GL-8-01 |
| GL-8-03 | P0 | Webhooks LIVE + Resend PROD smoke | Ops | GL-8-02 |
| GL-8-04 | P0 | Ensayo pagos supervisados | Ops+Dev | GL-8-03 |
| GL-8-05 | P1 | Actualizar lapse URL a canónico si usaba vercel.app | Ops | GL-8-02 |

---

## FASE 9 — Hardening post go-live (no bloquea Conditions)

| ID | Pri | Tema | Resp | Estado |
| --- | --- | --- | --- | --- |
| GL-9-01 | P1 | FIN-P1-06 TTL private booking | Dev | TODO |
| GL-9-02 | P1 | FIN-P1-03 renovación GROUP mensual | Dev | TODO |
| GL-9-03 | P1 | FIN-P1-05 conciliación | Dev | TODO |
| GL-9-04 | P1 | dueAt si Producto lo exige (GL-0-05) | Dev | NEEDS_DECISION |
| GL-9-05 | P1 | Gate GROUP enrollment OPEN si Producto lo exige (GL-0-06) | Dev | NEEDS_DECISION |
| GL-9-06 | P2 | CSP, Sentry, backup drill, health `ACADEMIA_ENV` | Dev/Ops | TODO |
| GL-9-07 | OOS | Marketing release | Producto | OOS |

---

## Secuencia calendario (vie 18 → mar 22)

```text
Vie–Sáb   GL-0 + GL-1 (CI + review + merge QA) + GL-2 migrate/smoke
          || paralelo: GL-4 Resend QA, GL-5 TEST keys, GL-6 decisión Meet
Dom–Lun   GL-3 finance QA + GL-5 sandbox paths + GL-7 promote a main + migrate PROD (vercel.app)
Martes AM GL-8 DNS → TLS → health → webhooks LIVE → Resend PROD → ensayos
Post      GL-9 hardening; Marketing OOS
```

### Paralelo seguro

- Resend QA ∥ migrate QA  
- Meet decisión ∥ finance smoke  
- Preparar vars PROD LIVE ∥ validación QA (sin webhooks canónicos)

### Solo martes

- DNS / TLS canónico  
- Webhooks LIVE a `spanish2go.online`  
- Resend smoke con URLs canónicas  
- Ensayos LIVE

---

## Criterios READY WITH CONDITIONS

Todos deben cumplirse:

1. QA: registro + #75 + al menos un path de pago TEST o MANUAL validado.  
2. PROD: código go-live en `main` + migraciones Neon aplicadas.  
3. PROD: health+login en `academia-prod.vercel.app`.  
4. **Martes hecho:** health canónico `spanish2go.online` pass/pass.  
5. Al menos un path de cobro supervisado en PROD (MANUAL cuenta).  
6. Meet/Zoom API **o** política URL manual aceptada.  
7. Resend PROD smoke **o** plan temporal documentado con riesgo aceptado.  
8. Marketing no es gate.  
9. Decisiones GL-0-05/06 registradas (aceptar status quo #75 o backlog fechado).

## Criterios READY

Conditions + ambos PSP LIVE smoke + Meet/Zoom o URL policy + lapse cron verde + backup drill documentado.

---

## Referencias cruzadas

- Checklist pre-martes: `GO_LIVE_PRE_TUESDAY_CHECKLIST.md`  
- Runbook martes: `GO_LIVE_TUESDAY_RUNBOOK.md`  
- Bloqueantes: `GO_LIVE_BLOCKERS.md`  
- Auditoría: `ENVIRONMENT_AUDIT.md`, `PROD_READINESS.md`  
- Finanzas: `docs/audits/FINANCE_AUDIT.md`, DECISIONS #75  
