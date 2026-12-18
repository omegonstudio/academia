# FINANCE_AUDIT — Módulo de Finanzas (Academia)

**Fecha:** 2026-12-18  
**Alcance:** auditoría funcional y técnica (solo lectura).  
**Fuera de alcance de corrección en esta etapa:** modificar código, migraciones, estados o datos.  
**Nota de alcance de producto:** la etapa de corrección prioriza **pagos de clases/cursos** (1:1, grupo, privadas AMP-06). Las **suscripciones/membresía Nivel Plata** comparten el ledger `Charge`/`Payment` pero no se deben mezclar semánticamente con cargos de clase; se documentan como dominio adyacente.

Fuentes: `apps/api/prisma/schema.prisma`, migraciones finance, `packages/shared/src/finance.ts` + `student-finance.ts`, `apps/api/src/domain/finance/*`, rutas HTTP finance/student-hub/classes/groups/private-classes, UI `/dashboard/finance*`, `/dashboard/student/finance`, DECISIONS #41/#44/#53/#65/#73, tests `*.test.ts` del dominio finance.

---

## 1. Resumen ejecutivo

El ledger financiero MVP **está implementado de verdad** (no mock): Charge → Payment → (opcional) RevenueAllocation / Refund, con adapters Mercado Pago y Stripe, webhooks idempotentes, comprobantes de transferencia, auto-charge 1:1/grupo, checkout alumno y booking privado.

**Fuente de verdad del cobro:** `Payment.status` (SUCCEEDED congela el resultado). `Charge.status=PAID` es sincronizado en `succeedPayment`, no es autoridad independiente.

### Listo / sólido
- Unicidad parcial de cargos por sesión / enrollment+periodo.
- Un Payment “vivo” (PENDING|SUCCEEDED) por Charge + historial de reintentos (#53).
- Checkout no marca el cargo como pagado; solo crea Payment PENDING + URL PSP.
- Webhooks MP/Stripe: fetch recurso, validan importe/moneda, `WebhookEvent` unique, `succeedPayment` atómico.
- Routing ARS→MP, USD/EUR→Stripe; MANUAL admin / approve submission.

### Bloqueante / crítico para PROD (clases/cursos)
| ID | Hallazgo (corto) |
| --- | --- |
| **FIN-P0-01** | **No existe política de acceso a clases por deuda.** Cualquier alumno FULL con enrollment ve `meetingUrl` aunque tenga Charge OPEN asociado. |
| **FIN-P0-02** | **No existe concepto de vencimiento (`dueAt`) ni estado “vencido”.** No se puede bloquear por “cargo vencido” sin diseño + migración. |
| **FIN-P0-03** | Cancelar/soft-delete clase o unenroll **no cancela** Charges OPEN → deuda huérfana / cobros inconsistentes. |
| **FIN-P0-04** | Panel admin de finanzas muestra **IDs cortos**, no nombre del alumno ni concepto legible de clase/curso → operación PROD frágil. |

### Importante
| ID | Hallazgo |
| --- | --- |
| **FIN-P1-01** | `cancelCharge` en dominio **sin ruta HTTP/UI**. |
| **FIN-P1-02** | Charge `PAID` permanece tras Payment `REFUNDED` → paneles que cuenten `paidCharges` sobrestiman. |
| **FIN-P1-03** | Auto-charge GROUP solo en enroll del **mes actual**; sin job de renovación mensual. |
| **FIN-P1-04** | Auto-charge post-commit best-effort: sesión puede existir sin Charge (retry seguro, no compensación). |
| **FIN-P1-05** | Sin job/API de **conciliación** post-outage (PAY-RECON ya en PRODUCTION_READINESS). |
| **FIN-P1-06** | Private booking abandonado deja Charge OPEN + scaffold académico sin TTL. |
| **FIN-P1-07** | Portal alumno: contexto por IDs/`description`; sin nombres de curso/clase hidratados; sin “vencidos”. |

### Mejora
| ID | Hallazgo |
| --- | --- |
| **FIN-P2-01** | UI admin no usa `createChargeBrowser` (backfill solo API). |
| **FIN-P2-02** | Columnas `onlineCourseId` en Charge sin createCharge LMS productivo + CHECK comercial sin rama online. |
| **FIN-P2-03** | TeacherSettlement desacoplado de allocations (snapshot). |
| **FIN-P2-04** | Tests: fuerte dominio/webhook mock; falta E2E PSP live + acceso-por-deuda + conciliación. |

**Veredicto:** el núcleo ledger/PSP es maduro para operar **si** se acepta cobro sin bloqueo de aula y UX de IDs. Para el objetivo declarado (PROD con integridad + bloqueo por deuda vencida + panel operable), hay **P0 de producto/diseño** antes de “cerrar finanzas”.

---

## 2. Arquitectura financiera actual

```text
Evento académico / comercial
        │
        ▼
   Charge (OPEN)  ← obligación snapshot (monto/moneda inmutables)
        │
        ├── student checkout / admin MANUAL / submission approve
        ▼
   Payment (PENDING → SUCCEEDED | FAILED | CANCELLED → REFUNDED)
        │
        ├── succeedPayment (TX)
        │     ├── Charge → PAID
        │     ├── RevenueAllocation ORIGINAL (si NO membership)
        │     └── hooks: membership activate / private booking confirm
        │
        └── Refund total → Payment REFUNDED + Allocation REVERSAL (clases)
                           Charge permanece PAID

PaymentSubmission = evidencia de transferencia (NO ledger) hasta APPROVED → MANUAL succeed
AcademyFinanceSettings = % vigente (no reescribe freezes)
TeacherSettlement = snapshot operativo adeudado / MARKED_PAID (sin payout automático)
```

Payment Domain → Provider adapters (`payment-provider.ts`): stubs sin creds; Preference / Checkout Session con creds.

---

## 3. Modelos y relaciones

### Entidades ledger
| Modelo | Rol |
| --- | --- |
| `Charge` | Obligación: student + unidad comercial XOR (classSession \| enrollment+period \| subscription) |
| `Payment` | Movimiento; snapshot amount/currency del Charge |
| `Refund` | 1:1 con Payment (reembolso total MVP) |
| `RevenueAllocation` | Freeze split ORIGINAL/REVERSAL |
| `TeacherSettlement` | Liquidación docente por periodo/moneda |
| `PaymentSubmission` | Comprobante; no es Payment |
| `WebhookEvent` | Inbox PSP idempotente `(provider, providerEventId)` |
| `AcademyFinanceSettings` | `academyPercentage` ∈ {40…90} |

### Académicos / contextuales
`Student`, `Enrollment`, `Course` (precio lista), `Group`, `ClassSession`, `PrivateClassBooking` (chargeId opcional).

### Estados Charge
`OPEN` \| `PAID` \| `CANCELLED` — **no hay OVERDUE ni dueAt**.

### Estados Payment
`PENDING` \| `SUCCEEDED` \| `FAILED` \| `CANCELLED` \| `REFUNDED`.

### Integridad anti-duplicado (evidencia migraciones)
- 1 Charge por `class_session_id` (partial unique).
- 1 Charge por `(enrollment_id, period_start, period_end)`.
- 1 Payment vivo PENDING|SUCCEEDED por charge.
- `idempotency_key` unique; provider ref unique.
- CHECK `charges_commercial_unit_check` (incluye rama membership).

### Fuente de verdad
1. **Payment.status** (dinero).  
2. Charge (quién debe qué).  
3. RevenueAllocation (split histórico).  
4. Submission / WebhookEvent / Settlement = auxiliares.

---

## 4. Flujo de generación de cargos

| # | Trigger | Archivos | Idempotencia |
| --- | --- | --- | --- |
| 1 | `POST /classes` ONE_TO_ONE | `classes.ts` → `auto-charge-runner` → `auto-charge.ts` → `charge-service` | Unique `classSessionId` + re-lookup |
| 2 | `POST /groups/:id/classes/generate` | `groups.ts` → mismo ensure por sesión | Idempotente; GROUP no crea por sesión |
| 3 | `POST /groups/:id/students` GROUP_120 | `groups.ts` → `ensureAutoChargeForEnrollmentMonth` | Unique enrollment+periodo; **solo mes actual** |
| 4 | `POST /finance/charges` | `finance.ts` | Misma lógica dominio; UI admin no lo expone |
| 5 | Private booking | `private-classes` TX `charge.create` directo | Unique session; no pasa por `charge-service` |
| 6 | Membership checkout *(adyacente)* | `membership-checkout.ts` | Lógica reuso OPEN; **sin** unique PG por subscription+period |

### Qué NO genera Charge
- Cancel/soft-delete clase, unenroll, reschedule (`startAt` in-place).
- LMS online access (“Does not create Charge”).
- `cancelCharge` sin callers HTTP.

### Cancel / abandono / reprogramación
| Evento | ¿Toca Charge? |
| --- | --- |
| Cancelar clase | No |
| Unenroll | No |
| Reschedule | No (mismo `classSessionId`) |
| Cambio plan membership pending | Sí — cancela Charge OPEN |

---

## 5. Flujo de pagos

### Checkout alumno
`startStudentCheckout` (`student-checkout.ts`):
- Exige Charge OPEN owned.
- Crea Payment PENDING (o reusa PENDING) + URL PSP.
- **No** llama `succeedPayment` → **no** pasa Charge a PAID.

### Confirmación
Solo `succeedPayment` (webhook / `POST .../succeed` MANUAL / approve submission):
- Valida Charge OPEN, transiciones Payment, freeze allocation (si aplica).

### Manual / transferencia
- Admin MANUAL create + succeed.
- Submission → APPROVED → MANUAL Payment + succeed (T6).

### Transiciones inválidas
Guardadas en `payment-transitions.ts` + validaciones `payment-service.ts` / `charge-service.ts`.  
Checkout sobre Charge PAID → error. Succeed con sibling SUCCEEDED → conflicto.

### Gap semántico post-refund
Payment `REFUNDED` + Charge sigue `PAID` → summary `paidCharges` engañoso (FIN-P1-02).

---

## 6. Integraciones con proveedores

### Mercado Pago
- Preference con `external_reference = chargeId`.
- Webhook: firma/secret según env; fetch payment; prefer `preference_id` → Payment; fallback charge; valida amount/currency; `processProviderWebhook` + `succeedPayment`.
- Tests: `mercadopago-webhook.test.ts` (mocks).

### Stripe
- Checkout Session; webhook native verify; amount_total/currency vs Payment; idempotencia `WebhookEvent`.
- Tests: `stripe-webhook.test.ts`, HTTP en `finance.test.ts`.

### Reglas moneda
`providerForCurrency`: ARS→MP; USD/EUR→Stripe. Pares inválidos rechazados en `createPayment`.

### Live PROD
Código listo; **ensayo live no verificado** (ops). Stubs si faltan creds.

---

## 7. Control de acceso a clases

### Estado actual (verificado)
- Acceso académico: enrollment / ownership de clase + `accessScope` (`FULL` vs `MEMBERSHIP_ONLY`).
- `MEMBERSHIP_ONLY` bloquea rutas académicas (membresía lapse/refund) — **no** es deuda de clase.
- `GET /classes`, calendar, detalle clase, hubs alumno/profe exponen `meetingUrl` **sin** consultar Charges OPEN.
- Frontend: link “abrir reunión” si hay URL; **no** hay gate por pago.

### Relación cargo ↔ clase
- ONE_TO_ONE / privada: Charge.`classSessionId`.
- GROUP: Charge por enrollment+mes, **no** por sesión individual.

### Política de producto **aprobada** (2026-12-18) — pendiente de implementar

#### A. Acceso a clase / `meetingUrl` (backend authority)

**Modelo clase-a-clase (ONE_TO_ONE / cargo por sesión, privadas AMP-06 unitarias):**
- El alumno **puede tener solo 1 adeudada** (como máximo **un** Charge de clase en `OPEN`) — confirmado 2026-12-18.
- Con **0 u 1** Charge de clase `OPEN` → **sí se muestra** `meetingUrl` (puede cursar debiendo una).
- Con **2 o más** OPEN → no debería ocurrir; si ocurre, **ocultar** `meetingUrl` hasta regularizar.
- Impedir generar una **segunda** obligación de clase si ya hay 1 OPEN (tope duro), salvo override staff.

**Modelo paquete (prepago / pack / membresía u oferta multi-clase cuando exista):**
- Si el alumno **debe el paquete que compró** (Charge del paquete/`subscription` o pack en `OPEN` / no confirmado) → **no se muestra** la clase (`meetingUrl`).
- Hoy en código el “paquete” productivo más cercano es **membresía Nivel Plata** (`Charge.subscriptionId`) y, a futuro, **packs N** (aún «Próximamente»). Misma regla: deuda del paquete = sin aula.

**Común:**
- Enforcement en **API** al serializar sesiones/calendar/hub para `STUDENT` (nullificar `meetingUrl` o 403 en join).
- Staff (Director/Admin/Teacher) **no** se bloquea por deuda del alumno.
- No basta ocultar el link solo en el frontend.

#### B. Cancelación de clase y cobro (FIN-P0-03)

| Situación | Efecto sobre el cobro |
| --- | --- |
| Cancelación avisada con **≥ ventana de anticipación** (default **2 días** = 48 h antes de `startAt`) | **No se cobra**: cancelar Charge `OPEN` (si no hay Payment `SUCCEEDED`). |
| Cancelación con **menos de la ventana** (default &lt; 2 días) | **Se cobra igual**: Charge `OPEN` permanece (o se asegura cargo). |
| Aviso “en la clase previa” (cancelación comunicada con anticipación suficiente / ≥ ventana) | Entra en el caso **no cobrar**. |

**Configuración:**
- La ventana de anticipación es **configurable por academia** (default 48 h), editable por SUPER_ADMIN/DIRECTOR (ajustable en el tiempo; no hardcode permanente).
- Staff puede **intervenir manualmente** (anular o forzar cobro de un Charge concreto) vía cancel/succeed MANUAL.

#### C. Fuera de esta política (sigue P0/P1 aparte)
- Enriquecer panel admin con nombres (FIN-P0-04).
- Conciliación, renovación GROUP mensual, etc.

---


## 8. Problemas encontrados (detalle)

### FIN-P0-01 — Sin bloqueo de acceso por deuda de clase
- **Descripción:** Alumno con Charge OPEN (1:1 o grupo) puede ver y abrir `meetingUrl`.
- **Evidencia:** sin referencias finance en `class-session-service` / list calendar; hubs solo enrollment; middleware `access-scope` no mira Charges de clase.
- **Impacto:** riesgo de servicio sin cobro en PROD.
- **Archivos:** `apps/api/src/domain/classes/class-session-service.ts`, `http/routes/classes.ts`, `http/routes/student-hub.ts`, UI classes/calendar.
- **Solución:** política §7 + enforcement central al serializar sesiones para STUDENT.
- **Test:** integration — alumno con Charge OPEN vencido no recibe `meetingUrl`; con PAID sí; teacher sí.

### FIN-P0-02 — Sin vencimiento de cargos
- **Descripción:** Schema/DTO Charge sin `dueAt`/`OVERDUE`. “Vencido” no existe en dominio.
- **Evidencia:** `schema.prisma` model Charge; `CHARGE_STATUSES` = OPEN|PAID|CANCELLED; `student-finance` summary sin overdue.
- **Impacto:** no se puede cumplir requisito de bloqueo por vencidos ni paneles “vencidos”.
- **Archivos:** schema Charge, `packages/shared/src/finance.ts`, UI finance.
- **Solución:** decidir regla de negocio + migración `dueAt` (o computed) + labels UI; **no** inventar sin aprobación.
- **Test:** unit fecha vencida; portal lista overdue.

### FIN-P0-03 — Cancel/unenroll no limpia Charges OPEN
- **Descripción:** clase cancelada o alumno dado de baja dejan obligación OPEN.
- **Evidencia:** DELETE/PATCH classes sin finance; unenroll soft sin `cancelCharge`; `cancelCharge` sin HTTP.
- **Impacto:** cobros indebidos / deuda fantasma.
- **Archivos:** `classes.ts`, `groups.ts`, `charge-service.ts` (`cancelCharge`).
- **Solución:** al soft-cancel clase 1:1 → cancel Charge OPEN (si no PENDING/SUCCEEDED bloqueante); unenroll → política explícita (cancel OPEN del periodo o prorrateo deferred).
- **Test:** cancel sesión → Charge CANCELLED; unenroll → según política.

### FIN-P0-04 — Panel admin ilegible para operación
- **Descripción:** tablas con `shortId(studentId)`, contexto ID de clase/matrícula; sin nombre/apellido ni título de curso/clase; sin emisión/vencimiento claros.
- **Evidencia:** `apps/web/src/app/dashboard/finance/page.tsx`, `finance-display.ts`.
- **Impacto:** errores operativos, reconciliación manual imposible a escala.
- **Solución:** API list enrich (studentName, courseName, classLabel, dueAt) o join en BFF; IDs en tooltip/secondary.
- **Test:** UI/contract — response incluye nombres; snapshot no rompe ownership.

### FIN-P1-01 — cancelCharge sin API
- Evidencia: solo definición en `charge-service.ts`.
- Impacto: staff no anula OPEN salvo caminos membership pending.
- Solución: `POST /finance/charges/:id/cancel` + permiso `finance.update` + UI.

### FIN-P1-02 — Charge PAID tras refund
- Evidencia: `refund-service.ts` no actualiza Charge.
- Impacto: métricas/portal engañosos.
- Solución: documentar “PAID = alguna vez cobrado” o introducir estado/`netStatus` en DTO portal; tests summary.

### FIN-P1-03 — GROUP sin renovación mensual automática
- Evidencia: `ensureAutoChargeForEnrollmentMonth` solo en enroll.
- Impacto: meses siguientes sin cargo automático.
- Solución: job/cron mensual (similar membership lapse) o cargo en generate/calendar.

### FIN-P1-04 — Auto-charge best-effort post-commit
- Evidencia: DECISIONS #44; runner tras create class.
- Impacto: clase sin cargo hasta retry manual `POST /finance/charges`.
- Solución: alerta/métrica + backfill UI; o outbox.

### FIN-P1-05 — Sin conciliación operativa
- Evidencia: PRODUCTION_READINESS PAY-RECON; no hay servicio reconcile.
- Impacto: webhooks fallidos / pagos huérfanos indetectables.
- Solución: comando/report: OPEN sin payment; SUCCEEDED+OPEN; amount mismatch; WebhookEvent failed; PSP orphan keys.

### FIN-P1-06 — Private booking PENDING sin TTL
- Evidencia: scaffold crea Charge+session; sin cancel automático.
- Impacto: slots/cargos zombie.
- Solución: expire job o cancel booking → cancelCharge OPEN.

### FIN-P1-07 — Portal estudiante incompleto vs objetivos
- Evidencia: `student-finance-portal.ts` + UI: openAmountByCurrency sí; sin overdue; chargeContextLabel por IDs; payments listados aparte (relación chargeId manual).
- Solución: enriquecer DTO; agrupar cargo↔pago; badges vencido.

### FIN-P2-* 
Ver resumen ejecutivo (create charge UI, online course columns, settlements snapshot, cobertura E2E).

---

## 9. Riesgos para producción

1. **Cobrar sin poder negar el aula** (P0-01/02) si el negocio exige prepago.  
2. **Deuda fantasma** tras cancelaciones (P0-03) → reputación + disputes PSP.  
3. **Operación ciega** con IDs (P0-04) → errores de refund/approve.  
4. **Meses GROUP sin facturar** (P1-03) → pérdida de revenue.  
5. **Sin conciliación** (P1-05) tras outage webhook.  
6. Credenciales live / DNS / Resend son ops (fuera del ledger) pero bloquean ensayo real.

---

## 10. Archivos involucrados

| Área | Paths |
| --- | --- |
| Schema | `apps/api/prisma/schema.prisma`; migraciones `20260916210000_finance`, `20260925230000_charge_commercial_unique`, `20261116190000_payment_retry_history`, `20261116200000_payment_submission`, `20261212130000_charge_membership_commercial_unit`, `20261218140000_teacher_avatar_private_classes` |
| Shared | `packages/shared/src/finance.ts`, `student-finance.ts`, `payment-submissions.ts` |
| Dominio | `apps/api/src/domain/finance/*`, `membership/membership-checkout.ts`, `private-classes/*` |
| HTTP | `http/routes/finance.ts`, `student-hub.ts`, `student-membership.ts`, `classes.ts`, `groups.ts`, `private-classes.ts` |
| UI | `apps/web/src/app/dashboard/finance/**`, `student/finance`, `lib/finance-display.ts`, `lib/student-finance.ts` |
| Docs | `docs/DECISIONS.md` #41/#44/#53/#65/#73; `docs/audits/PRODUCTION_READINESS_AUDIT.md` |

---

## 11. Tests existentes y faltantes

### Existentes (útiles)
| Archivo | Cubre |
| --- | --- |
| `finance-domain.test.ts` | succeed, transitions, allocation, refund |
| `auto-charge.test.ts` | ensure 1:1 / enrollment idempotencia |
| `student-checkout.test.ts` | OPEN only, retry keys |
| `mercadopago-webhook.test.ts` / `stripe-webhook.test.ts` | amount mismatch, duplicate events, succeed |
| `payment-submission-*.test.ts` | create/review/approve |
| `student-finance-portal.test.ts` | ownership summary |
| `finance.test.ts` (HTTP) | settings authz, charge/pay/webhook/settlement |
| `membership-checkout.test.ts` | *(adyacente)* |

### Faltantes críticos
- [ ] Acceso clase / `meetingUrl` condicionado a deuda (no existe feature).  
- [ ] Vencimientos / overdue.  
- [ ] Cancel clase → cancel Charge.  
- [ ] Unenroll → política charge.  
- [ ] Conciliación report.  
- [ ] E2E PSP sandbox/live supervisado.  
- [ ] Private booking expire.  
- [ ] Admin finance enriched names (contract test).  
- [ ] Refund → representación correcta en portal (PAID vs REFUNDED).

Unitarios verdes **no** equivalen a integridad operativa PROD.

---

## 12. Plan de correcciones (prioridad — pendiente de aprobación)

### Fase A — Diseño
1. ~~Aprobar acceso / cancelación~~ → **aprobado 2026-12-18** (§7 A/B).  
2. ~~1 adeudada OK y ve clase~~ → **confirmado**.  
3. Paquete = membresía ahora + packs N cuando existan.

### Fase B — P0 — **Done (#75)**
1. ~~Setting academia `classCancellationNoticeHours` (default 48) + UI settings.~~  
2. ~~Al cancelar clase: si `startAt - now >= notice` → `cancelCharge` OPEN; si no → mantener cobro.~~  
3. ~~Gate `meetingUrl` STUDENT: ocultar si deuda de **paquete** OPEN; o si Charges clase OPEN **≥ 2**.~~  
4. ~~Tope: no acumular más de 1 Charge clase OPEN (clase-a-clase).~~  
5. ~~Enriquecer listados admin (`studentName`) — FIN-P0-04.~~

### Fase C — P1
5. ~~HTTP `cancelCharge` + UI.~~ **Done** (`POST /finance/charges/:id/cancel` + Anular).  
6. Summary neto post-refund.  
7. Cron GROUP mensual o equivalente.  
8. Reporte/job conciliación.  
9. TTL private booking PENDING.

### Fase D — P2 / ops
10. UI create charge; limpiezar online-course Charge; settlements UX.  
11. Ensayo MP/Stripe live + checklist go-live.

---

## Apéndice — Clasificación rápida

| ID | Sev | Tema |
| --- | --- | --- |
| FIN-P0-01 | P0 | Acceso clase sin mirar deuda |
| FIN-P0-02 | P0 | Sin due/overdue |
| FIN-P0-03 | P0 | Cancel/unenroll sin cancel Charge |
| FIN-P0-04 | P0 | Panel admin IDs |
| FIN-P1-01 | P1 | cancelCharge sin API |
| FIN-P1-02 | P1 | PAID tras refund |
| FIN-P1-03 | P1 | GROUP sin renovación |
| FIN-P1-04 | P1 | Auto-charge best-effort |
| FIN-P1-05 | P1 | Sin conciliación |
| FIN-P1-06 | P1 | Booking privado zombie |
| FIN-P1-07 | P1 | Portal alumno incompleto |
| FIN-P2-01…04 | P2 | UX create charge, online cols, settlements, E2E |

---

*Fin de la auditoría. No se modificó código de producto. Esperar aprobación explícita antes de implementar correcciones.*
