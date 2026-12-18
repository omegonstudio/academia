# GO_LIVE_ACTION_PLAN — Orden de ejecución

**Fecha:** 2026-12-18 (update noche)  
**Objetivo:** **CONDITIONAL vercel.app** (alcanzado en código/DB) → **READY WITH CONDITIONS** (post martes + Resend + pago) → **READY**.  
**Acciones Ops priorizadas:** [`OPS_PENDING_OWNER.md`](./OPS_PENDING_OWNER.md).

Responsables: **Dev** = ingeniería repo · **Ops** = operador (DNS, Vercel env, Neon, PSP, Resend).

**Estado ejecución:** A2 (promote+migrate) **DONE**; A5-3 lapse **DONE** (vercel.app); A1 DNS **congelado a martes**; A3 Resend **PENDIENTE Ops**; A4-1 E2E sandbox **parcial** (firma 401 OK; replay/checkout Ops).

---

## Fase 0 — Congelar alcance

| ID | Pri | Entorno | Acción | Dueño | Criterio de aceptación |
| --- | --- | --- | --- | --- | --- |
| A0-1 | — | PROD | Confirmar Marketing **OOS** | Producto | No requisito Ready |
| A0-2 | — | All | No pagos LIVE no supervisados | Ops | Sin cobros reales fuera de ensayo |

---

## Fase 1 — DNS canónico PROD (bloqueante)

| ID | Pri | Entorno | Descripción | Archivos / sistemas | Dueño | Dependencias | Criterio de aceptación |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **A1-1** | P0 OPS | PROD | Apuntar `spanish2go.online` a Vercel; quitar A `162.241.230.134` | Registrar DNS, Vercel `academia-prod` | Ops | — | `dig` ya no muestra Bluehost; sitio no es WordPress |
| **A1-2** | P0 OPS | PROD | Emitir/verificar TLS | Vercel Domain | Ops | A1-1 | HTTPS válido |
| **A1-3** | P0 OPS | PROD | Smoke health canónico | `GET https://spanish2go.online/api/health` | Ops | A1-2 | `configuration: pass`, `database: pass` |
| **A1-4** | P1 OPS | QA | Cerrar checklist DNS `spanish2go.omegon.com.ar` si TXT pendiente | Vercel/DNS | Ops | — | Ya health OK (**X** 2026-12-18); confirmar panel Verified |

---

## Fase 2 — Promover código go-live

| ID | Pri | Entorno | Descripción | Archivos / sistemas | Dueño | Dependencias | Criterio de aceptación |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **A2-1** | P0 | QA | Merge PR [#31](https://github.com/omegonstudio/academia/pull/31) → `qa` tras CI verde | GitHub | Dev | CI | `/registro` 200 en QA |
| **A2-2** | P0 OPS | QA | `db:deploy` unpooled Neon QA | Migraciones `20261218180000`, `20261218190000` | Ops | A2-1 | Tablas/columnas presentes; API sin error schema |
| **A2-3** | P0 | QA | Smoke registro + approve + invite | UI `/registro`, applications | Dev+Ops | A2-2, Resend opcional | Flujo completo; sin doble approve |
| **A2-4** | P0 | QA | Smoke #75 deuda/cancel | Clases + finance | Dev | A2-2 | 1 deuda ve link; 2ª reserva 409; cancel ≥48h anula Charge |
| **A2-5** | P0 | PROD | PR `qa` → `main` tras OK director | GitHub / Vercel `academia-prod` | Dev | A2-3/A2-4, A1-3 recomendado | Deploy Ready en vercel.app + canónico |
| **A2-6** | P0 OPS | PROD | `db:deploy` unpooled Neon PROD | Mismas migraciones | Ops | A2-5 | Sin drift schema |

---

## Fase 3 — Email (Resend)

| ID | Pri | Entorno | Descripción | Dueño | Criterio |
| --- | --- | --- | --- | --- | --- |
| **A3-1** | P1 OPS | QA | `NOTIFICATIONS_ENABLED` + `RESEND_*` + `APP_PUBLIC_URL` | Ops | `email-status` configured true |
| **A3-2** | P1 OPS | QA | Smoke inbox invite / reset / payment | Ops | Mail recibido |
| **A3-3** | P1 OPS | PROD | Idem sender dominio Prod | Ops | Idem Prod |

---

## Fase 4 — Pagos

| ID | Pri | Entorno | Descripción | Dueño | Criterio |
| --- | --- | --- | --- | --- | --- |
| **A4-1** | P1 OPS | QA | MP/Stripe **TEST** + webhooks a host QA | Ops | Checkout → webhook → SUCCEEDED |
| **A4-2** | P0 OPS | PROD | MP/Stripe **LIVE** + secrets; webhooks a `spanish2go.online` | Ops | A1-3 |
| **A4-3** | P0 | PROD | Ensayo supervisado: membresía + 1:1/privada + submission MANUAL | Ops+Dev | Tres paths verdes |
| **A4-4** | P1 | All | Documentar FIN-P0-02 / P1 abiertos aceptados o backlog fechado | Producto | Decisión en DECISIONS/TODO |

---

## Fase 5 — Clases Meet/Zoom + lapse

| ID | Pri | Entorno | Descripción | Dueño | Criterio |
| --- | --- | --- | --- | --- | --- |
| **A5-1** | P1 OPS | PROD | Credenciales Meet y/o Zoom **o** política URL manual firmada | Ops/Producto | status configured **o** decisión |
| **A5-2** | P1 | PROD | Smoke create/update/cancel reunión | Ops | URL persistida; mail si Resend |
| **A5-3** | P1 OPS | PROD | `MEMBERSHIP_LAPSE_*` Vercel + GitHub Action | Ops | **DONE** dry-run `lapsed:0` (URL→canónico martes T4.6) |

---

## Fase 6 — Hardening post-go-live (no bloquea CONDITIONS)

| ID | Pri | Tema | Dueño |
| --- | --- | --- | --- |
| **A6-1** | P1 | FIN-P1-06 TTL private booking | Dev |
| **A6-2** | P1 | FIN-P1-03 renovación GROUP mensual | Dev |
| **A6-3** | P1 | FIN-P1-05 conciliación | Dev |
| **A6-4** | P1 | FIN-P0-02 dueAt (si negocio lo exige) | Dev |
| **A6-5** | P2 | CSP, Sentry, backup drill Neon | Dev/Ops |
| **A6-6** | P2 | Health expone `ACADEMIA_ENV` (ENV-P1-01) | Dev |
| **A6-7** | OOS | Marketing release futura | Producto |

---

## Orden recomendado (secuencia)

```text
A0 → A1 (DNS PROD) → A2 (merge+migrate QA→PROD) → A3 (Resend)
  → A4 (pagos ensayo) → A5 (Meet/lapse) → A6 (deuda técnica)
```

Paralelizable: A3 QA con A2; A5 no bloquea si hay URL manual.

---

## Definición de “READY WITH CONDITIONS”

- [ ] A1-3 health canónico OK  
- [x] A2-6 migraciones PROD aplicadas  
- [x] A2 registro + #75 validados al menos en QA  
- [ ] A3-3 o A3-2 + plan Prod email  
- [x] A4-3 al menos **un** path de cobro real/supervisado (MANUAL cuenta) — clase + membresía en vercel.app 2026-12-18  

- [x] Meet: URL manual aceptada **o** A5-1  
- [x] Marketing permanece OOS  

## Definición de “READY”

Conditions + A4-2 ambos PSP + A5-1/A5-2 + A5-3 + backup drill documentado.

---

## No hacer (esta auditoría)

- No mergear sin CI.  
- No `db:deploy` a ciegas en PROD sin backup/snapshot Neon.  
- No apuntar webhooks LIVE a preview URLs.  
- No compartir `AUTH_SECRET` / DB URLs entre QA y PROD.  
- No activar Marketing como gate de go-live.

---

*Referencias: `ENVIRONMENT_AUDIT.md`, `ENVIRONMENT_MATRIX.md`, `PROD_READINESS.md`, `docs/GO_LIVE_MVP_WEEK.md`, `docs/audits/FINANCE_AUDIT.md`.*
