# TODO — Academia

This is the executable project backlog. Keep it synchronized with `ROUTE-MAP.md` in every PR.

## Stage 0 — Foundation + Infrastructure — COMPLETE

### Objective
Establish a reproducible, environment-isolated, production-ready infrastructure
base before building academy product features. LaQQ was used as an architectural
reference only; Academia is independent.

### Audit outcome
The repository was **empty** — 7 tracked files, all markdown/Cursor rules, zero
code. `MASTER-PROMPT.md` claimed a pre-existing connected stack; that was not the
case, so Stage 0 was greenfield. LaQQ turned out to be Django + Vite, so only its
operational patterns were transferable.
See `docs/DECISIONS.md` (1) and `docs/LAQQ-REFERENCE.md`.

### Done
- [x] Audit repository structure — empty; nothing to reuse.
- [x] Audit architecture / roles / DB / ORM / routes — none existed.
- [x] Audit LaQQ patterns; record what was adopted and what was rejected (`docs/LAQQ-REFERENCE.md`).
- [x] Monorepo with npm workspaces: `apps/api`, `apps/web`, `packages/shared`.
- [x] Dockerize development (`docker-compose.dev.yml`, dev Dockerfiles, bind mounts).
- [x] Production Docker strategy (multi-stage, non-root, `output: standalone`, no exposed DB/API).
- [x] Strict DEV/PRODUCTION separation via `COMPOSE_PROJECT_NAME`, separate volumes and overrides; the override variable is `ACADEMIA_PROJECT` so a stray shell variable cannot redirect a destructive command.
- [x] Least-privilege env per service — web never receives `DATABASE_URL` or `AUTH_SECRET`.
- [x] `.env.example` with no real values; `.gitignore` covers `.env*`, dumps, keys.
- [x] PostgreSQL 17 for development, published on host port 5433 only in dev.
- [x] Versioned migration `20260912215052_init_identity`; applied by `migrate deploy`, never generated in a container.
- [x] snake_case database naming convention (`@map`/`@@map`) established before any model exists.
- [x] Container-side `DATABASE_URL` assembled with percent-encoding, plus a preflight config check that fails fast without printing values.
- [x] Idempotent SuperAdmin bootstrap for `omegon.info@gmail.com` (never overwrites a password).
- [x] Idempotent Director bootstrap via `DIRECTOR_EMAIL`/`DIRECTOR_PASSWORD` (default `saragarfu@gmail.com`; never demotes SUPER_ADMIN; never overwrites a password).
- [x] CI: lint, typecheck, unit, integration against real PostgreSQL, build, image builds, secrets hygiene.
- [x] Production CD from `main` only, gated by CI via `workflow_call`, migrations then health check.
- [x] GitHub Secrets documented (`docs/INFRASTRUCTURE.md`); app secrets stay on the server.
- [x] `GET /health` separating `configuration` from `database`; healthchecks on all three services.
- [x] Structured logging (`pino`) with central redaction; `no-console` enforced.
- [x] Backup/restore documented and scripted, with a restore drill (`docs/BACKUP-RESTORE.md`).
- [x] Centralised design tokens, every pair contrast-verified (`docs/ACCESSIBILITY.md`).
- [x] Public/private route boundary: `/dashboard` redirects server-side; `noindex` on private routes.
- [x] SEO baseline: per-page metadata, canonicals, Open Graph, `robots.txt`, `sitemap.xml`.
- [x] WCAG 2.2 AA baseline: skip link, landmarks, focus ring, labels, `role="alert"`, reduced motion.
- [x] 88 tests (77 unit + 11 integration).
- [x] `ROUTE-MAP.md` and `TODO.md` updated to the real state.
- [x] OpenAPI 3 (`GET /openapi.json`) + Swagger UI (`GET /docs`) via `/api/*`; cookie session; `API_DOCS_ENABLED`; smoke `docs/API-SMOKE.md`.

### Acceptance criteria — all verified
- [x] Development comes up reproducibly from empty volumes; all three services report healthy.
- [x] Next.js → Node.js → PostgreSQL verified end to end (`/api/health` through the proxy returns `ok`).
- [x] DEV and PRODUCTION configurations strictly separated.
- [x] The **production** stack was smoke-tested too, not only development: built and run from empty volumes with a deliberately hostile password containing `+ / = : @`, then verified for `/api/health`, login, `Secure` cookie, security headers, `scripts/health-check.sh`, and that neither the API nor the database publishes a host port. This found four defects that development could not expose (`docs/DECISIONS.md` 16–17).
- [x] No real secrets in Git — verified, and enforced by the `secrets-hygiene` CI job.
- [x] CI validates a PR; production deployment flow defined from `main`.
- [x] Healthcheck exists and was verified degrading to 503/`database: fail` and recovering.
- [x] Migrations reproducible: applied from an empty database in the container and in CI.
- [x] `omegon.info@gmail.com` provisioned as SUPER_ADMIN; real login verified, wrong password rejected.
- [x] `ROUTE-MAP.md` and `TODO.md` match reality.
- [x] SEO and accessibility applied in the first implementation.
- [x] Architecture does not depend on LaQQ.
- [x] No duplicate infrastructure introduced (there was none to duplicate).

### Known limits carried forward
- [x] Three-tier hosting: local Dev (`dev`) / Vercel QA (`qa` + Neon QA) / Vercel Prod (`main` + Neon PROD). DigitalOcean Compose deferred (`docs/DECISIONS.md` #54).
- [x] `ACADEMIA_ENV` (`local` | `qa` | `production`) — live payment-key rules only when `production`.
- [x] Fluid API CJS entry (`server.cjs` + `build-vercel-bundle.mjs`); `.vercelignore` excludes stale `apps/api/dist`.
- [x] Hosted smoke (2026-12-07): QA `https://academia-sigma-virid.vercel.app` — `/api/health` + Director/SuperAdmin login.
- [x] Vercel Prod project `academia-prod` (`main`, Node 22, `ACADEMIA_ENV=production` env skeleton).
- [x] Canonical domains mapped: QA `spanish2go.omegon.com.ar` → `academia`; Prod `spanish2go.online` → `academia-prod` (env URLs + CORS updated; DNS/TXT verification operator).
- [x] Neon PROD Marketplace on `academia-prod` + `db:deploy` + healthy deploy on `academia-prod.vercel.app` (2026-12-11). Follow-up: fix migration SQL `FinanceCurrency` → `finance_currency` in repo (hotfix applied on PROD only).
- [x] Promote `qa` → `main` (PR #29, 2026-12-15) + `db:deploy` Neon QA/PROD. Health OK.
- [ ] DNS/TLS for `spanish2go.online`: remove Bluehost A `162.241.230.134`; keep only Vercel `76.76.21.21` (dual A causes SSL failures). Then smoke custom host. Live Resend/MP/Stripe/Meet/Zoom still pending.
- [ ] DigitalOcean Prod migration when free-tier limits require it (workflow `production.yml` retained).
- Login throttle is per-process; needs a shared store before multiple API replicas (Stage 9).
- Design tokens remain provisional; brand lockup uses Spanish2Go spiral + wordmark (`apps/web/public/brand/`, `BrandMark`).
- TLS termination is expected from a reverse proxy in front of the stack; not in the Compose file.
- Migrations are forward-only; reversing a schema change requires a new migration.

## Stage 1 — Identity, Roles & Permissions — API + UI DONE

### Objective
Make access control real and manageable.

### Already in place from Stage 0
- `Role` enum with all five roles, in the database and in `@academia/shared`.
- Real login/logout/session with an HttpOnly cookie; the user is reloaded per request.
- `authenticate` and `requireRole` middleware.
- SUPER_ADMIN provisioned and verified end to end.

### Done
- [x] Provision DIRECTOR via `POST /users/directors` (SUPER_ADMIN only + `requirePermission(users, create)`).
- [x] Provision ADMINISTRATIVE via `POST /users/administratives` (`requirePermission(users, create)`; SUPER_ADMIN/DIRECTOR bypass).
- [x] Provision TEACHER via `POST /users/teachers` (`requirePermission(users, create)`; SUPER_ADMIN/DIRECTOR bypass).
- [x] Provision STUDENT via `POST /users/students` (`requirePermission(users, create)`; SUPER_ADMIN/DIRECTOR bypass; TEACHER denied without grant).
- [x] Granular permission model (module/action): `Permission` + `RolePermission` in Prisma, catalog in `@academia/shared`, `hasPermission` domain query (SUPER_ADMIN/DIRECTOR bypass catalog; others need grants).
- [x] HTTP surface for permissions: `GET /permissions/catalog` + `GET|POST|DELETE /roles/administrative/permissions`.
- [x] Director (and SUPER_ADMIN) can grant/revoke ADMINISTRATIVE RolePermission. Gate: `permissions.read` / `permissions.update` via `requirePermission` (SUPER_ADMIN/DIRECTOR bypass).
- [x] `requirePermission(module, action)` on permission-management and user-provisioning routes.
- [x] Academy feature routes (Stages 2–4) enforce authz server-side via `requirePermission` and/or ownership scopes (not UI-only).
- [x] Role-aware `/dashboard` from server session role; hub links to existing modules (students, teachers, calendar).
- [x] Authorization matrix tests for **Stage 1** protected API routes (`authorization-matrix.test.ts`; positive/negative across five roles; client claims ignored).
- [x] Permission-change audit trail: append-only `permission_change_audits` on GRANT/REVOKE of ADMINISTRATIVE permissions (no audit UI).
- [x] UI `/dashboard/permissions` — Director/SuperAdmin grant/revoke ADMINISTRATIVE from real catalog.
- [x] UI `/dashboard/administratives` — provision ADMINISTRATIVE (create-only; no list endpoint in API).
- [x] UI `/dashboard/settings` — session/identity surface (no finance/config APIs in Stage 1).

### TODO (remaining Stage 1)
- [ ] Expand authorization-matrix coverage beyond Stage 1 routes → tracked under Stage 9.
- [x] List/detail/patch ADMINISTRATIVE profiles + optional HR salary (#55).
- [x] Completar ABM administrativos (baja / activo-inactivo; verificar gaps de edición) → **AMP-04** (DELETE soft-deactivate + UI Desactivar/Reactivar).

### Acceptance criteria
- Unauthorized API requests fail. *(met for implemented routes)*
- UI does not expose inaccessible actions. *(met: Stage 1 admin nav gated to SUPER_ADMIN/DIRECTOR; API remains authority)*
- Administrative users can only perform granted actions. *(met via grants + bypass rules)*
- Director controls Administrative permissions. *(API + UI met)*
- SuperAdmin has technical access. *(met)*

## Stage 2 — Students & Teachers — API + UI DONE

### Objective
Create the academy's people registry.

### Done
- [x] Student CRUD (API `/students` + UI `/dashboard/students` + `[id]`; perfil 1:1 con User; baja lógica).
- [x] Teacher CRUD (API `/teachers` + UI `/dashboard/teachers` + `[id]`; perfil 1:1 con User; availability; baja lógica).
- [x] Level field (CEFR A1–C2 on Student and Teacher).
- [x] Active/inactive state (Student/Teacher + User soft deactivate).
- [x] Basic profile (firstName, lastName, level, email via User; Teacher availability).
- [x] Teacher status/availability foundation (`AVAILABLE` | `UNAVAILABLE` | `LIMITED`).
- [x] Access-control tests (registry suites + ownership for STUDENT and TEACHER).

### TODO
- *(none for Stage 2 MVP registry — later UX polish lives in Stages 7–8)*
- Post-MVP: profesor → N niveles (checkboxes) → **AMP-02** (done); selector privado de profesores para estudiantes → **AMP-05**.

### Acceptance criteria — met
- Director/Admin with permission can manage records.
- Teachers cannot see unrelated private data (own-read ownership).
- Students can only see their own private data (own-read ownership).

## Stage 3 — Assignments & Academic Structure — API + UI DONE (history deferred)

### Objective
Model who teaches whom and which educational offering they belong to.

### Done
- [x] Student-teacher assignment (API `GET|POST|DELETE /students/:id/teacher`; UI `/dashboard/assignments`; 1 estudiante → 1 profesor **actual**; sin historial).
- [x] Prevent teacher self-assignment (actor TEACHER blocked server-side; identidad desde sesión).
- [x] Course + Group foundation (API `/courses` + `/groups` CRUD; UI `/dashboard/courses` + `/dashboard/groups` (+ `[id]`); soft delete).
- [x] Group → Teacher assignment (API + UI on Group detail; un teacher actual; sin historial; self-assign TEACHER permitido con `groups.update`).
- [x] ScheduleOption catalog + Group.scheduleOptionId (API `/schedule-options`; selección en Group detail; label derivado).
- [x] 1:1 / Group service configuration (`Course.serviceType`; `durationMinutes` derivado en UI, no editable).
- [x] Group capacity max 15 (Enrollment UI + API; rechazo del 16.º; display `n / 15`).
- [x] Teacher-training course/group (`Course.courseType`: REGULAR | TEACHER_TRAINING).
- [x] Enrollment model (API + UI on Group detail; soft deactivate; sin historial).
- [x] Weekly schedule **catalog** foundation (ScheduleOption; ClassSession generate/calendar → Stage 4).

### TODO
- [ ] Assignment history (reemplazos no conservan filas históricas).
- [x] Profesores auxiliares en grupos (principal + auxiliares; split diferido) → **AMP-01** (done 2026-12-14).
- [x] Filtros de asignación por niveles compatibles estudiante↔profesor → **MEJ-01** (con **AMP-02**, done 2026-12-14).

### Acceptance criteria
- Director can assign a student to a teacher. *(met via API + UI)*
- Assignment is persisted as the **current** link (not a historical audit trail). *(met; history deferred)*
- Teacher cannot create an assignment for themselves. *(met)*
- Group cannot exceed 15 active students. *(met)*

## Stage 4 — Classes & Calendar — CORE API + CALENDAR UI DONE (partial stage)

### Objective
Operate real live classes.

### Done
- [x] Class session CRUD (API `/classes`; instancia concreta; soft delete; UI `/dashboard/classes` + `[id]`).
- [x] 60/90-minute 1:1 + 120-minute group validation (`Course.serviceType` → duración derivada).
- [x] Weekly ClassSession generation (`POST /groups/:id/classes/generate`; ScheduleOption + `getAcademyBusinessConfig`; máx. 90 días; UI en `/dashboard/classes`; `classes.create` only).
- [x] Meeting URL (`ClassSession.meetingUrl` https opcional; manual o Google Meet provisionado).
- [x] Calendar API (`GET /classes/calendar?from&to`; rango civil en timezone de academia; lectura enriched).
- [x] Calendar UI (`/dashboard/calendar`; mes civil; lista real vía API; ownership del backend; links a detalle).
- [x] Class Sessions UI (`/dashboard/classes` + `[id]`; create/edit/soft-delete; datos reales; authz en API).
- [x] Conflict detection (mismo Teacher; overlap half-open; create/PATCH 409; generate `conflictCount`; lock `teachers FOR UPDATE`).
- [x] Academy business timezone (`ACADEMY_TIMEZONE` IANA; default `America/Argentina/Buenos_Aires`; vía `getAcademyBusinessConfig`).
- [x] Attendance (`GET|POST /classes/:id/attendance`, `PATCH .../:studentId`; PRESENT|ABSENT; enrollment activo; Teacher write ownership; Student self-read).
- [x] Class notes (`GET|POST /classes/:id/notes`, `PATCH|DELETE .../:noteId`; content trim 1–4000; Teacher write ownership; Student read-only).
- [x] ClassSession read ownership (`Group.teacherId` / active Enrollment; GET list/id/calendar).
- [x] ClassSession write ownership (`POST`/`PATCH`/`DELETE`; admin vía `classes.*`; TEACHER del Group; STUDENT denegado; generate sigue `classes.create`).
- [x] Unique/idempotencia `(groupId, startAt)` para generación (`@@unique` + `skipDuplicates`).
- [x] Attendance + Notes UI on `/dashboard/classes/[id]` (roster via enrollments when `groups.read`; STUDENT read-only; API authz authoritative).
- [x] Automated coverage for smoke gaps: enrollment 16th → 400 (HTTP asserts); teacher overlap create/PATCH 409 + generate `conflictCount` (HTTP); ADMINISTRATIVE positive grants on students/teachers/courses/groups/classes (+ attendance/notes via `classes.update`).

### TODO (remaining Stage 4 / deferred)
- [ ] Timezones avanzados (por usuario/group; UI de configuración).
- [ ] Broader recurrence / RRULE (beyond weekly generate).
- [ ] GiST/EXCLUDE constraint on teacher ranges (requires denormalized `teacherId` on ClassSession — deferred; see #33).
- [x] Google Meet create/update/delete + `meetingDescription` (Calendar event id persisted).
- [x] Zoom meeting create/update/delete + `zoomMeetingId` (S2S OAuth; XOR with Meet / manual URL; UI selector Meet/Zoom/none; Calendar link event via `createLinkEvent`).
- [x] UI for weekly generate (`ClassGenerationDialog` → `POST /groups/:id/classes/generate`).
- [ ] Browser E2E (Playwright/Cypress) — out of unit/API smoke scope.
### Acceptance criteria — core met; stage not complete
- Teacher and student can see scheduled classes within ownership scope. *(met via API + calendar + classes UI)*
- Meeting link opens the configured external classroom when `meetingUrl` is set. *(met)*
- Attendance and notes persist. *(met via API + ClassSession detail UI)*
- Invalid durations are rejected. *(met)*

## Stage 5 — Materials

### Objective
Make class material available in context.

### Status
- **Stage 5A — Design:** DONE
- **Stage 5B — API + Storage:** DONE
- **Stage 5C — UI (contextual):** DONE

### TODO — API + Storage (5B) — DONE
- [x] File upload (presigned PUT + complete).
- [x] PDF/audio/image/link support (no video).
- [x] Attach to class XOR course.
- [x] Access control (permissions + Teacher ownership + Student entitlement).
- [x] Teacher upload via Group.teacherId ownership.
- [x] Student download/view (READY + entitlement; signed GET).
- [x] Validation (MIME allowlist, size limits, filename, HTTPS links).
- [x] MinIO (dev) / DigitalOcean Spaces (prod) via S3-compatible adapter.
- [x] Soft delete (`isActive=false` via `materials.update`; no `materials.delete`).

### TODO — UI (5C) — DONE
- [x] Course detail — sección Materiales del curso.
- [x] ClassSession detail — sección Materiales de la clase.
- [x] Crear LINK, subir FILE (intent → PUT → complete), descargar/abrir, editar metadata, soft-delete.
- [x] STUDENT read-only en UX; mutaciones gated por rol; authz real en API.

### Explicitly out of scope (not Stage 5C)
- Student Hub / Teacher Hub materials dashboards.
- `/dashboard/materials` hub route.
- Finance, antivirus, orphan cleanup, queues, advanced storage lifecycle.
- Browser E2E completo.

### Acceptance criteria
- Student sees only materials they are entitled to access. *(API + contextual UI)*
- Teachers can manage permitted materials. *(API + contextual UI)*
- Invalid uploads are rejected safely. *(API + early UX validation)*
- Stage 5 UI contextual — DONE.

## Stage 6 — Finance

### Objective
Track payments and settlements using the academy's **configurable** revenue split
(not a hardcoded 40/60 forever).

### Status
- **Stage 6A — Design / decisions:** DONE (`docs/DECISIONS.md` #41 + #44)
- **Stage 6B-1 — Finance Foundation + Domain:** DONE
  (Prisma models/migration, shared finance types, domain services, unit +
  PostgreSQL integration tests). No HTTP / OpenAPI / UI / provider SDKs.
- **Stage 6B-2 — Finance API:** DONE
- **Stage 6C — Finance UI:** DONE (integrated `/dashboard/finance*`)
- **Stage 6D — Auto-charge:** DONE
  (ClassSession → Charge for ONE_TO_ONE; Enrollment+month → Charge for GROUP_120;
  PostgreSQL unique indexes; Payment MANUAL remains explicit)

### Business rule — revenue split (academy config) — #41
- Single **current** academy setting: `academyPercentage` ∈
  `{40, 50, 60, 70, 80, 90}`. Default: **40** (Teacher **60**).
- Teacher share is always derived: `teacherPercentage = 100 - academyPercentage`.
  Do not allow two independent writable percentages.
- Allowed pairs: 40/60, 50/50, 60/40, 70/30, 80/20, 90/10.
- Frozen allocations may retain legacy `20|30` from older payments (read-only).
- Who may **change** the config: **SUPER_ADMIN** and **DIRECTOR** only.
  ADMINISTRATIVE, TEACHER and STUDENT cannot modify it.
- **Freeze (#41 + #44):** on `Payment.status → SUCCEEDED`, create immutable
  `RevenueAllocation` with frozen `academyPercentage` and amounts; later config
  / price / teacher changes do not rewrite frozen rows.

### MVP model closed in 6A (#44)
- Charge / Payment / RevenueAllocation / TeacherSettlement.
- ONE_TO_ONE_60|90 → Charge per ClassSession; GROUP_120 → Charge per Enrollment
  + monthly period (**auto-charge on ClassSession create/generate and on enroll**).
- Course list price: `amountMinor` + `currency` ∈ {ARS, USD, EUR}; snapshot on Charge.
- ARS → Mercado Pago; USD/EUR → Stripe; MANUAL for authorized admin ops.
- 1 Payment → 1 Charge; integer `floor` rounding; total refund + reversal only.
- No automated payout; no FX; no partial refunds; no chargebacks; no ledger /
  invoices / taxes; no FinanceAuditLog in MVP.

### TODO — Stage 6B-1 (Foundation + Domain) — DONE
- [x] Persist `academyPercentage` settings (domain validation; HTTP authz in 6B-2).
- [x] Course price (`amountMinor` + `currency`).
- [x] Charge / Payment / RevenueAllocation / TeacherSettlement / Refund /
      WebhookEvent (Prisma + domain).
- [x] Payment lifecycle + Freeze on SUCCEEDED (#41/#44).
- [x] Rounding tests (allowed pairs + remainder; freeze immutability).
- [x] Total refund + REVERSAL allocation (negative minors).
- [x] TeacherSettlement owed / MARKED_PAID.
- [x] Idempotency constraints (payment key, provider ref, allocation kind).

### TODO — Stage 6B-2 (Finance API)
- [x] HTTP routes + OpenAPI for finance settings / charges / payments /
      refunds / settlements / allocations.
- [x] Authorization via `finance.*` + ownership (SUPER_ADMIN/DIRECTOR mutate %).
- [x] Provider boundary (MP / Stripe stubs / MANUAL).
- [x] Webhook HTTP endpoints + DB idempotency (`WebhookEvent`).

### TODO — Stage 6C (Finance UI)
- [x] `/dashboard/finance` wired to API (settings, lists, MANUAL succeed, refund, mark-paid).
- [x] `/dashboard/finance/students/[id]` + `/dashboard/finance/teachers/[id]`.
- [x] Student/Teacher hubs finance surfaces — `/dashboard/student/finance` + `/dashboard/teacher/earnings` (Stages 7–8).

### TODO — Stage 6D (Auto-charge) — DONE
- [x] Unique indexes: one Charge per ClassSession; one per Enrollment+period.
- [x] Idempotent `createChargeForClassSession` / `createChargeForEnrollmentPeriod`.
- [x] Auto-charge ONE_TO_ONE after `POST /classes` and generate.
- [x] Auto-charge GROUP_120 current month after enroll.
- [x] Domain + PostgreSQL integration tests; smoke ONE_TO_ONE → MANUAL → allocation.
- [x] Payment remains explicit (never auto-created).

### Discovered (2026-10-16) — student finance empty with classes present
- **Verified:** `GET /students/me/finance` + UI work; empty copy only when API returns
  `charges=[]` and `payments=[]` (errors show as Alert, not as empty).
- **Verified (PG):** student `agustin.devfs@gmail.com` (“yo omegon”) has active
  `GROUP_120` enrollment + class sessions but **0 charges**; DB has **0**
  enrollment-period charges at all (all existing charges are ONE_TO_ONE /
  `class_session_id`).
- **Rule:** GROUP_120 auto-charge runs on enroll (current month) and silently
  no-ops if Course has no list price; ONE_TO_ONE charges on ClassSession create —
  having classes ≠ having charges.
- **Gap (future):** no backfill when Course price is set *after* enroll; Director
  can create Charge via `POST /finance/charges` (`ENROLLMENT_PERIOD` /
  `CLASS_SESSION`). ARS → MP; USD/EUR → Stripe (Debate is USD today).

### Discovered (2026-11-03) — student payments / comprobantes
- [x] Informe `docs/audits/STUDENT_PAYMENTS_PENDING_AUDIT.md` (post–PROD-01; versionado en `99caae4`).
- **Hallazgo UI:** CTA Pagar solo si Charge `OPEN` sin Payment; `PENDING` sin botón (cerrado en T1); FAILED/CANCELLED + `Payment.chargeId @unique` = sin segundo intento (T2).
- **Hallazgo medios:** MP/Stripe/MANUAL en dominio; transferencia/QR propios **inexistentes** (T3–T6 comprobantes).
- [x] **T1** Continuar pago PENDING — rama `feature/payments-t1-resume-checkout`; CTA + mensaje sin URL; reusa Payment/idempotency.
- [x] **T2** Reintentos FAILED/CANCELLED — rama `feature/payments-t2-retry-policy`; migración parcial unique; DECISIONS #53; late webhook recovery.
- [x] **T3** PaymentSubmission + eventos + API student create/list — rama `feature/payments-t3-submissions`; migración `20261116200000_payment_submission`.
- [x] **T4** Upload privado receipts/ — rama `feature/payments-t4-receipt-storage`; MIME/magic/size; AV pendiente.
- [x] **T5** Bandeja admin review — rama `feature/payments-t5-admin-review`; under_review/correction/reject + UI; approve ledger en T6.
- [x] **T6** Aprobación financiera — rama `feature/payments-t6-approve-submission`; MANUAL succeed + allocation; idempotente.
- [x] **T7** Notificaciones comprobante — rama `feature/payments-t7-notifications`; Resend/in-app a Director/SuperAdmin; sin adjuntos.
- [x] **T8** Regresión — rama `test/payments-t8-regression`; API unit 634 OK; web lint/typecheck/test/build OK (sin smoke PSP live).
- [x] **T9** Docs readiness — rama `docs/payments-t9-readiness`; audit + readiness + TODO/ROUTE-MAP sincronizados.

### Explicitly out of MVP (future)
- Automated teacher payouts.
- Partial refunds; chargebacks.
- FX / multi-currency list prices.
- Invoices; taxes; full accounting ledger; advanced reconciliation.
- Backfill / repair job for GROUP_120 months when price was missing at enroll.
- Native Academia bank transfer / QR providers; Telegram payment alerts (no infra today).
- Administrative salary liquidation / settlements (HR field only — #55).
- Per-group / per-charge revenue-split overrides (teacher profile override only — #55).

### Acceptance criteria (product — met by design in 6A; implemented in 6B/6C)
- Director (and SuperAdmin) can select exactly one of the four allowed splits;
  default is academy 40% / teacher 60%.
- Teacher percentage is never an independent writable value.
- ADMINISTRATIVE / TEACHER / STUDENT cannot change the split.
- For a given `amountMinor` under the **active** config, shares match that config
  via integer `floor` (#44).
- Already-frozen Allocations keep their frozen split after a config change
  (Freeze — #41/#44).
- Payments remain decoupled from Finance domain logic (Payment Domain → Provider).

## Integration — New Frontend (`academia-front`) — READY TO EXECUTE

### Objective
Replace `apps/web` with the UI from `omegonstudio/academia-front`, wired to the
existing Express API (`/api` proxy, HttpOnly session, `@academia/shared`).

### Source (cloned 2026-09-24)
- Clone path: `/home/titin/Documentos/omegon/00-OMEGON/academia-front`
- Remote: `https://github.com/omegonstudio/academia-front.git` (SSH keys still fail;
  HTTPS with stored credentials works)
- HEAD: `cc45a9e` — v0.app project (`prj_2tuDpDGnvafvlirlbzP0XO2L0cCa`)
- UI shell production-wired (Fases 2–4); sin `academy-data`

### Stack inventory (front nuevo)
| Item | academia-front | monorepo `apps/web` hoy |
| ---- | -------------- | ----------------------- |
| Next | 16.3.3 | 16.3.5 |
| React | 19 | 19.3 |
| Package manager | **pnpm** (+ lock) | **npm** workspaces |
| UI | shadcn / `@base-ui/react` / lucide | tokens propios + Tailwind |
| Tailwind | 4.3 + `tw-animate-css` | 4.3 |
| Shared types | **none** (`lib/academy-data.ts` mocks) | `@academia/shared` (Fase 3–4) |
| API proxy | **none** (`next.config.mjs` mínimo) | rewrite `/api` → `API_INTERNAL_URL` |
| `output: standalone` | **no** | sí (Docker prod) |
| Lint / tests | **no** | eslint + vitest |
| `ignoreBuildErrors` | **true** (quitar) | false |
| Env | solo `NODE_ENV`; **no** `NEXT_PUBLIC_*` | `API_INTERNAL_URL`, `NEXT_PUBLIC_APP_URL` |
| Analytics | `@vercel/analytics` (prod) | no |

### Auth / data reality
- **Fase 2 DONE:** login/logout/me reales; cookie HttpOnly; sin DEV bypass;
  shell y settings muestran identidad de `/auth/me`; nav Permisos/Administrativos
  solo SUPER_ADMIN/DIRECTOR (UX gate; API sigue siendo autoridad).
- **Fase 3 DONE:** módulos operativos cableados a `/api/*` + `@academia/shared`.
- **Fase 4:** calidad — sin `academy-data`; landing one-page; a11y; CI verdes.

### Route diff vs `ROUTE-MAP.md`

| Ruta monorepo | academia-front | Notas |
| ------------- | -------------- | ----- |
| `/` | `[x]` home oferta Spanish2Go | Secciones + CTA asesoría; catálogo en `/cursos` |
| `/profesores-no-nativos` `/pildoras-educativas` `/mentorias` `/blabla2go` `/asesoria` | `[x]` | Copy documentado; sin booking inventado |
| `/about` `/courses` `/teachers` `/contact` | **no restauradas** | Rutas EN legacy; oferta en rutas ES nuevas |
| `/login` | `[x]` UI | Cookie real; sin DEV localStorage (Fase 2) |
| `/dashboard` | `[x]` hub | Gate `/auth/me`; módulos API real (Fase 3) |
| `/dashboard/students` + `[id]` | `[x]` API real | Soft-delete; filtro activos/inactivos; reactivar; borrar definitivo si inactivo; teacher assign |
| `/dashboard/teachers` + `[id]` | `[x]` API real | level + availability; filtro activos/inactivos; reactivar; borrar definitivo si inactivo |
| `/dashboard/assignments` | `[x]` API real | `POST/DELETE /students/:id/teacher` |
| `/dashboard/courses` + `[id]` | `[x]` API real | `courseType`/`serviceType`/`durationMinutes`; soft-delete; filtro activos/inactivos; reactivar; borrar definitivo si inactivo |
| `/dashboard/groups` + `[id]` | `[x]` API real | teacher + scheduleOptionId + enrollment máx. 15; soft-delete; filtro activos/inactivos; reactivar; borrar definitivo si inactivo |
| `/dashboard/online-courses` + `[id]` | `[x]` API real | pestañas Borradores/Publicados/Archivados; restaurar; borrar definitivo si archivado y sin historial |
| `/dashboard/classes` + `[id]` | `[x]` API real | CRUD + generate; attendance + notes + materials |
| `/dashboard/calendar` | `[x]` API real | `GET /classes/calendar?from&to` (mes civil) |
| `/dashboard/permissions` | `[x]` API real | Catalog + grant/revoke ADMINISTRATIVE |
| `/dashboard/administratives` | `[x]` create-only | `POST /users/administratives` (sin list) |
| `/dashboard/settings` | `[x]` sesión `/auth/me` + logout | Theme local OK (Fase 2) |
| Materials contextual | `[x]` course + class | LINK + FILE 3-step; soft-delete |
| Attendance/Notes panels | `[x]` class detail | API real |
| Generate semanal | `[x]` | `POST /groups/:id/classes/generate` |
| Finance / student hub / teacher hub | ausentes | OK — Fase 5 |

### Shape mismatches críticos (UI → API)
1. **Course:** drop `level`/`studentCount`; add `courseType`, `serviceType`, derived
   `durationMinutes`; optional `amountMinor`+`currency`.
2. **ClassSession:** drop `SCHEDULED|IN_PROGRESS|COMPLETED|CANCELLED` and free-form
   duration; use `startAt` + group→course duration; soft `isActive`.
3. **Assignment:** no `Assignment` entity UI-model; use
   `GET|POST|DELETE /students/:id/teacher` + `{ teacherId }`.
4. **Attendance/Notes/Materials:** replace string fields with real list/mutate APIs.
5. **Group:** wire `teacherId`, `scheduleOptionId`, enrollments `n/15`.
6. **IDs:** demo `stu-1` → UUID from API.

### Strategy — **A confirmada**
Reemplazar **contenido** de `apps/web` con UI de `academia-front`, **conservando**
del monorepo: `package.json` name `@academia/web`, Dockerfiles, `output: standalone`,
rewrites `/api`, security headers, eslint/vitest scripts, dependencia
`@academia/shared`. Migrar a **npm** (no introducir pnpm en el monorepo).
Sibling clone queda como referencia hasta merge completo; no es workspace.

---

### Fase 0 — Ingesta — DONE
- [x] Clonar `academia-front` (HTTPS) a path sibling.
- [x] Documentar stack / rutas / auth / mocks / env.
- [x] Diff vs `ROUTE-MAP.md`.
- [x] Decidir estrategia **A**.

### Fase 1 — Cableado monorepo
- [x] Copiar UI (`app/`, `components/`, `lib/`, `public/`, tokens CSS) dentro de
      `apps/web/src` (o estructura acordada) sin romper workspaces.
- [x] Portar deps UI: `class-variance-authority`, `clsx`, `tailwind-merge`,
      `lucide-react`, `@base-ui/react`, `shadcn`/anim — vía **npm** en `apps/web`.
- [x] Fusionar `next.config`: keep rewrites + standalone + headers; drop
      `ignoreBuildErrors`.
- [x] Theme CSS: adoptar tokens v0 **o** mapear a tokens AA actuales; documentar
      contraste (purple primary puede fallar AA — re-check).
- [x] Quitar `@vercel/analytics` o dejarlo detrás de flag (no requerido MVP).
- [x] Smoke: typecheck/lint/test/build web + `GET /api/health` vía rewrite
      (compose full blocked por pull MinIO quay.io 401; API host + `next start`).

### Fase 2 — Auth & shell
- [x] Eliminar DEV localStorage + password hardcode del login.
- [x] Login → cookie HttpOnly; error genérico / 429; `router.refresh`.
- [x] Server `getSession()` via `GET /auth/me` (`apps/web/src/lib/api.ts`).
- [x] Guard dashboard: redirect `/login` si no hay sesión (layout server-side).
- [x] Logout real `POST /auth/logout` en shell + settings.
- [x] Nav por rol: ocultar Permisos/Administrativos si no SUPER_ADMIN/DIRECTOR;
      no inventar grants en cliente.
- [x] `robots: { index: false }` en `/login` y `/dashboard/**`.
- [x] Skip link + landmarks (`nav`/`main`/`header`/`aside` + skip link).
- [x] Tests auth-shell + getSession; typecheck/lint/test/build web OK.
- [x] Smoke real: login SuperAdmin → dashboard identidad → logout → redirect login.

### Fase 3a — Membership Plans UI (Nivel Plata)
UI-only; sin pagos ni API de suscripción.

- [x] Ruta `/dashboard/membership` dentro del Dashboard Shell.
- [x] Nav «Membresía» en sección Academia (sin tocar `auth-shell`).
- [x] Tres planes (monthly / quarterly / annual) desde datos configurables.
- [x] Selección interactiva local + `onSelectPlan` listo para cablear.
- [x] Beneficios comunes, pausa e info de cancelación.
- [x] Prep. conceptual `isLegacyPrice` / `legacyPrice` (sin mostrar sin datos).
- [x] Tests de datos + typecheck/lint/test/build.

### Fase 3.1 — Docker compose estandarizado
- [x] Documentar/`COMPOSE_FILE` para bare `docker compose up` ≡ base+dev.
- [x] MinIO bajo profile `materials` (stack core: db+api+web sin quay).
- [x] Volumen anónimo para `apps/api/src/generated` (evita EACCES root-owned).
- [x] `npm run smoke` (`scripts/smoke-web.sh`) — login/dashboard/membership/logout.
- [x] README + INFRASTRUCTURE + API-SMOKE actualizados.

### Fase 3 — Módulos operativos (orden de ejecución)
Cada ítem = sustituir `demo*` + fake save por fetch `/api/...` + schemas shared +
estados loading/vacío/error.

- [x] **3.1** Estudiantes list/create/detail/patch/soft-delete ↔ `/students`
- [x] **3.2** Profesores idem ↔ `/teachers` (+ `level`, `availability`)
- [x] **3.3** Asignaciones ↔ `/students/:id/teacher` (sin entity Assignment)
- [x] **3.4** Cursos ↔ `/courses` (rehacer formularios a `courseType`/`serviceType`)
- [x] **3.5** Grupos detail: teacher + `schedule-options` + enrollment máx. 15
- [x] **3.6** Clases CRUD + generate ↔ `/classes` + `POST /groups/:id/classes/generate`
- [x] **3.7** Calendar ↔ `GET /classes/calendar?from&to` (civil dates)
- [x] **3.8** Class detail: attendance + notes panels (API real)
- [x] **3.9** Materials section en course + class (LINK + upload 3-step)
- [x] **3.10** Permisos: catalog + grant/revoke ADMINISTRATIVE (no fake timeout)
- [x] **3.11** Administrativos: solo `POST /users/administratives`
- [x] **3.12** Settings: datos de `/auth/me` + logout; theme local OK *(cubierto en Fase 2)*

### Fase 4 — Calidad
- [x] Borrar `lib/academy-data.ts` (sin imports restantes; fixtures viven en tests).
- [x] Validar requests/responses con `@academia/shared` (`api.ts` + `api-browser.ts`).
- [x] Decisión producto: landing one-page — no restaurar `/about|/courses|/teachers|/contact`;
      `ROUTE-MAP.md` + `sitemap` (`publicRoutes` = solo `/`) actualizados.
- [x] Contraste AA (`--muted-foreground`) + `prefers-reduced-motion` + focus visible.
- [x] Typecheck/lint/test/build CI verdes; `ignoreBuildErrors` ausente en `next.config.ts`.
- [x] Actualizar `ROUTE-MAP.md` estados UI post-swap.

### Fase 5 — Fuera de esta integración (no bloquear)
- [x] Finance UI (Stage 6B-2/6C) — `/dashboard/finance*` integrado.
- [x] Auto-charge (Stage 6D) — ClassSession/Enrollment → Charge → Finance UI.
- [x] Student Hub (Stage 7A) — `/dashboard/student*` operable.
- [x] Hubs `/dashboard/teacher/*` (Stage 8) — Teacher Hub operable.
- [ ] Hub `/dashboard/materials`.
- [ ] Dark mode como requisito de producto (hoy es preferencia UI v0).

### Acceptance
- [x] `apps/web` sirve UI nueva en compose (dev: `npm run dev` / `docker compose up`;
      MinIO opcional `--profile materials`; smoke: `npm run smoke`).
- [x] Login SuperAdmin seed end-to-end (sin DEV bypass) — cubierto por `npm run smoke`.
- [x] Mutación real verificada en students, teachers, classes, materials, permissions.
- [x] Ningún `setTimeout` success ni mutación solo-local en módulos MVP
      (`setTimeout` solo limpia toasts tras mutación API real).
- [x] `ROUTE-MAP.md` + esta sección sincronizados.

## Stage 7 — Student UX

### TODO — Stage 7A (Student Hub MVP) — DONE
- [x] `GET /students/me` (+ materials / attendance self-scope).
- [x] Dashboard próxima clase (calendar ownership).
- [x] Mis clases (próximas / pasadas).
- [x] Mis materiales (LINK/FILE via download existente).
- [x] Mi asistencia (read-only).
- [x] Finanzas alumno (`GET /students/me/finance`).
- [x] Checkout alumno (`POST …/charges/:chargeId/pay` → PENDING).
- [x] Nav STUDENT sin superficie admin/finance.
- [x] Tests ownership + frontend helpers + smoke STUDENT.

### MVP STATUS (post Stage 7A + checkout)

| Área                | Estado                                                     |
| ------------------- | ---------------------------------------------------------- |
| Auth                | Operable                                                   |
| Admin operations    | Operable                                                   |
| Academic operations | Operable                                                   |
| Classes             | Operable                                                   |
| Materials           | Operable (contextual; no hub global)                       |
| Finance             | Operable (MANUAL admin + student checkout stubs)           |
| Finance admin       | Operable (`/dashboard/finance`)                            |
| Automatic charges   | Operable (ONE_TO_ONE + GROUP_120)                          |
| Student Hub         | Operable (7A + finance + checkout)                         |
| Student Finance     | Operable (portal + Pagar OPEN → PENDING)                   |
| Teacher Hub         | Operable (8)                                               |
| Teacher Earnings    | Operable (scoped allocations/settlements)                  |
| Membership          | Operable (UI planes)                                       |
| MP/Stripe           | Live when credentials set; stub checkout + webhook otherwise |

### Pendiente (post-MVP hub)
- [ ] Progress / analytics.
- [x] Student finance portal — DONE (self-scoped).
- [x] Student checkout MVP — DONE (PENDING + webhook).
- [x] Mercado Pago end-to-end (dev): Preference + `notification_url` via `API_PUBLIC_URL` / ngrok; native webhook fetch+verify; sandbox checkout URL; tests mocked (live sandbox payment still manual with ngrok).
- [x] Stripe end-to-end (dev): Checkout Session when `STRIPE_SECRET_KEY` set; native webhook (`checkout.session.*`) fetch+verify Session; Stripe CLI/`whsec_` forward to `POST /finance/webhooks/stripe`; tests mocked (live TEST card still manual).

## Stage 8 — Teacher UX

### TODO — Stage 8 Teacher Hub MVP — DONE
- [x] `GET /teachers/me` (+ students / materials / attendance self-scope).
- [x] Dashboard próxima clase (calendar ownership).
- [x] Mis clases (próximas / pasadas → detalle para asistencia/notas).
- [x] Mis alumnos (Assignment ∪ Enrollment en grupos propios).
- [x] Asistencia RO agregada + write en clases propias.
- [x] Notas vía ClassSession ownership existente.
- [x] Materiales owned (Group.teacherId).
- [x] Earnings RO (`/finance/allocations` + settlements scoped).
- [x] Nav TEACHER sin superficie admin.
- [x] Tests ownership + frontend helpers + smoke TEACHER + IDOR.

### Pendiente (post-MVP teacher)
- [ ] Progress analytics avanzada.
- [ ] Payout automático / requests.

## Stage 9 — Production Hardening

### Baseline established in Stage 0
Backups, recovery procedure, healthchecks, structured logging, CI/CD and the
SEO/accessibility baselines already exist. This stage deepens them.

### Done (go-live slice)
- [x] Hosted Dev/QA/Prod env separation documented (local Compose; Vercel QA+Neon QA; Vercel Prod+Neon PROD; DO deferred).
- [x] Notifications: in-app + Resend email on user create, teacher assignment, class meeting link.
- [x] Live payment providers (Mercado Pago Preference + Stripe Checkout Session) when credentials set; stubs otherwise.
- [x] Mercado Pago native webhooks: signature + GET `/v1/payments/{id}` before ledger update; production requires `MERCADOPAGO_WEBHOOK_SECRET` when token is set.
- [x] Sentry optional via `SENTRY_DSN` (`@sentry/node`).
- [x] Production deployment checklist (`docs/DEPLOY-CHECKLIST.md`).

### TODO (post go-live)
- [ ] Full SEO audit once real content and public pages are final.
- [ ] Full WCAG 2.2 AA audit, including screen-reader passes (NVDA/VoiceOver).
- [ ] Automated accessibility checks (axe) in CI.
- [ ] Core Web Vitals measurement and budget.
- [ ] Security review of the complete authorization surface.
- [ ] Authorization matrix test across all roles and modules.
- [ ] Metrics, tracing and alerting beyond Sentry.
- [ ] Replace the in-process login throttle with a shared store, enabling >1 API replica.
- [ ] Schedule backups on the production host and verify the offsite copy.
- [ ] Run and record the restore drill in production conditions.
- [ ] TLS termination and the reverse proxy in front of the stack (ops on DigitalOcean).
- [ ] Privacy/security documentation (personal data inventory, retention).

## Online courses (async LMS) — Fases 1–3 base — MVP DONE

Distinct from live `Course` → `Group` → `ClassSession`. Uses `OnlineCourse*` models + `online_courses` permissions.

### Done (MVP base — free enroll + admin + viewer)
- [x] Audit: do not reuse Enrollment/Group; new OnlineCourseAccess; Charge FKs optional for future paid flow.
- [x] Prisma migration `20261016010000_online_courses` + shared Zod contracts + `online_courses` permission catalog.
- [x] Domain: CRUD, modules/lessons reorder, assets (TEXT/LINK/VIDEO/DOCUMENT upload), access, progress LINEAR/OPEN, quiz, submissions.
- [x] HTTP: admin `/online-courses*`, public `/public/online-courses*`, student `/students/me/online-courses*`.
- [x] Web: `/dashboard/online-courses*`, `/cursos` (catálogo), `/cursos/[slug]`, `/dashboard/student/courses*`.
- [x] Browser client: `listPublicOnlineCoursesBrowser` + detalle/aula/admin existentes.
- [x] Tests: `online-courses.test.ts` (create/publish, access, enroll-free, progress, LINEAR, quiz strip, public filter, permissions); `online-course-media.test.ts` (precio, embeds, contenido pendiente).
- [x] OpenAPI paths for online courses (admin / public / student).
- [x] Sitemap enumeration of published `/cursos/[slug]` (catálogo `/cursos` + slugs PUBLISHED).
- [x] Integration test against real PostgreSQL (publish → enroll-free → progress).
- [x] Seed Spanish2Go estructura: `npm run db:seed:spanish2go` importa taller (5/5) + Mis 4 amigos (11/40) en DRAFT desde `_research_out/spanish2go_migration/*.json`. Sin URLs de assets (0% contenido interno). Precio EUR se persiste en `FinanceCurrency` (ARS|USD|EUR). Gap residual: autora requiere Teacher FK (no bloquea cierre MVP).
- [x] **LMS-01** — Candado LINEAR en mutaciones de alumno (`quiz/submit`, submissions) + tests HTTP (`feature/lms-01-linear-lock`).
- [x] **LMS-02** — Formulario integrado de creación/edición de lección (sin `window.prompt`) en `/dashboard/online-courses/[id]`.
- [x] **LMS-03** — Validación de publicación en dominio (`online-course-publish.ts`): título, descripción, ≥1 módulo, ≥1 lección publicada teachable (asset válido / quiz / `acceptsSubmission`), assets activos válidos; gate en `POST …/publish` y `PATCH status=PUBLISHED`; FE muestra requisitos; tests dominio + HTTP. Auditoría: `docs/audits/COURSES_LMS_AUDIT.md`; decisión #50.
- [x] **LMS-04** — Integridad módulo/lección: soft-delete sin hard-delete ni borrado histórico; gate alumno exige módulo+lección activos (H5); restore vía PATCH `isActive` (admin permite inactive); sin cascade write ni migración. Informe `docs/audits/LMS-04_MODULE_LESSON_INTEGRITY.md`; decisión #51.
- [x] **LMS-05** — Editor admin de quizzes multi-pregunta (H3): carga completa, guardado explícito, ConfirmDialog; upsert con `mode preserve` si hay attempts (bloquea delete/tipo); `attemptCount` en DTO; sin migración/versionado. Informe `docs/audits/LMS-05_QUIZ_ADMIN_EDITOR.md`; decisión #52.

### Front público Spanish2Go (oferta comercial)
- [x] Home + nav pública: Profesores no nativos, Cursos online, Píldoras, Mentorías, Blabla2Go, CTA asesoría gratis.
- [x] Páginas `/profesores-no-nativos`, `/pildoras-educativas`, `/mentorias`, `/blabla2go`, `/asesoria` con copy documentado en `_research_out/spanish2go_migration/OFERTA_COMERCIAL_PUBLICA.md`.
- [x] Blabla2Go admin-editable (#67): singleton DB + `/dashboard/blabla2go` (bajo Membresía) para precio/fecha/horario/copys; landing lee `GET /public/blabla2go`.
- [x] Catálogo `/cursos` reutilizado (`GET /public/online-courses`); cursos DRAFT no se publican solos.
- [x] Píldoras hub: cards clickeables → fichas internas scrapeadas (síndrome /
      debatir / hablar por los codos); sin “Fuente original” en UI; CTA interno
      `#suscribirse` (2026-12-15).
- [ ] Descargas reales de recursos/ebooks (“píldoras”) hospedadas en Academia
      (hoy: lead magnet vía formulario interno; archivo PDF aún externo/pendiente).
- [x] **MKT-01** — Contactos + tags + `POST /public/marketing/subscribe` +
      admin `/dashboard/marketing/contacts` (SA/Director) (#72).
- [x] **MKT-02** — Campañas draft/lista/send vía Resend (≠ Notification) +
      “Preparar post” (#72).
- [x] **MKT-03** — Blog admin + `/blog` público con tags compartidos; sitemap
- [x] **MKT-05** — Blog UX: cards públicas (portada condicional) + Editar/portada/autor
  en admin; listados públicos sin body Markdown (2026-12-18).
      solo PUBLISHED (#72). Estética definitiva / UI-01 queda iteración posterior.
- [ ] Permisos ADMINISTRATIVE `marketing.*` (fuera de slice 1C).
- [x] **MKT-04** — Import/export contactos CSV/Excel (plantilla + upsert
      merge tags; UI contactos; máx. 2000 filas) (#72).
- [ ] Double opt-in estricto / automatizaciones Mailchimp-like (import CSV
      básico ya en MKT-04).
- [ ] Booking automático de asesoría/mentorías (Spanish2Go usaba Booking Calendar; Academia solo mailto/tel).
- [ ] Inscripción/cobro Blabla2Go en plataforma.

### Post-MVP / known limits
- [ ] Paid self-serve checkout: Charge/Payment for online courses + grant access on `succeedPayment` (today: admin grant or free enroll; paid CTA is contact-only).
- [ ] `succeedPayment` still requires Group.teacherId — needs OnlineCourse.authorTeacherId resolution before paid charges.
- [ ] Quiz admin UI is a single SINGLE_CHOICE question editor (API supports full upsert).
- [ ] Certificates, ratings, analytics, advanced course duplication (Fase 4).
- [ ] Video file upload/transcoding (VIDEO is external HTTPS URL; DOCUMENT reuses Material MIME allowlist — no video MIME).
- [ ] Carga real de materiales Spanish2Go (vídeos/PDF/quizzes) cuando haya acceso legítimo a uTeach o exportación oficial.

### MVP closure acceptance (Stages 0–8 + LMS free enroll)
- [x] Smoke de aceptación ejecutado (2026-10-16): `npm run smoke` OK — SuperAdmin login, finance settings/lists, auto-charge ONE_TO_ONE → student checkout PENDING, Student Hub, Teacher Hub + earnings, logout. Integration PG online courses (publish → enroll-free → progress) OK (`./scripts/test-integration.sh`, 58 tests). OpenAPI online-courses paths + sitemap `/cursos/[slug]` verificados. Checkout pago LMS y Stage 9 ops quedan post-MVP.

## Auditoría funcional (2026-10-27) — plan por ramas

Fuente: auditoría integral sobre el tip de `dev` (no `main` desfasado).
Plan de ejecución: ramas cortas → PR → `dev` solo con CI/tests verdes
(`docs/BRANCHING.md` merge gates).

### Verificado ya en `dev` (no reabrir como “faltante”)
- [x] Auth UI Fase 2 — login/logout/`/auth/me`, sin DEV bypass, guards.
- [x] UI módulos Fase 3 — dashboard cableado a API (sin `academy-data`).
- [x] Stage 6B-2 Finance API + OpenAPI + authz + webhooks MP/Stripe.
- [x] Stage 6C Finance UI (`/dashboard/finance*`, student/teacher surfaces).
- [x] Stage 6D Auto-charge + Stages 7–8 hubs.

### Pendientes priorizados (post-auditoría)

- [x] **[FINANZAS][P1]** Ampliar `academyPercentage` a `{40,50,60,70,80,90}` (retirar 20/30).
  - Rama: `feature/finance-split-40-90` (DONE).

- [x] **[PERM][P2]** List endpoint para usuarios ADMINISTRATIVE (directorio) + ficha HR salario (#55).
  - Rutas: `GET/PATCH /administratives`, UI `/dashboard/administratives` + `[id]`.
  - Liquidación de salario administrativo: deferred (no Finance).

- [ ] **[FINANZAS][P2]** Backfill de Charge cuando el Course obtiene precio *después* del enroll
      (GROUP_120 hoy no-op silencioso sin list price).
  - Tipo: Funcionalidad faltante.
  - Workaround actual: `POST /finance/charges` manual.

- [ ] **[FINANZAS][P2]** Checkout pago LMS online courses + grant on `succeedPayment`
      (ya en Post-MVP / known limits arriba).

- [x] **[SEC][P1]** Hosted Vercel: `API_INTERNAL_URL` solo via binding; `.vercelignore` excluye `.env` y `apps/api/dist`; Neon vars sin depender del prefijo `academia_dev_*` en Production (mapear a `DATABASE_URL`).
  - Tipo: Seguridad / Ops.

- [x] **[DOCS][P3]** Promote estable `qa` → `main` tras validación director en QA.
  - DONE (2026-12-15): PR #29; Neon QA/PROD migrados; `/api/health` ok.
  - Tipo: Proceso.

### Criterio de merge por rama
Ver `docs/BRANCHING.md` § Merge gates. No mergear WIP.

## Stage 10 — MVP Functional Closure — DONE (Resend QA inbox still env-blocked)

### Objective
Close everyday academy ops before Multi-Director (#56), advanced hubs, or LMS
expansion: self-service accounts, international timezones, reliable Meet/Zoom
coordination, trustworthy notifications, and a cross-module logic audit.

### Out of scope
- Organizational scopes (#56); advanced LMS; RRULE; native video; gamification.
- Do not mix Stage 10 feature work with Prod DNS/ops cutover.

### Audit baseline (2026-12-11)
- Auth session (login/logout/me + login throttle) **done**; password recovery /
  activation invites / change-password **done** (AUTH-01..03).
- Academy IANA timezone + `ClassSession.startAt` timestamptz **done**; per-user
  timezone preference **done** (S10-TZ-01); viewer display **done** (S10-TZ-02).
- Meet/Zoom create/update/delete **done** (academy TZ); S10-MEET-01 past-retry
  fix applied; remaining orphan-remote gap documented.
- Notifications: lifecycle + payment + security hooks **done**; Resend inbox on
  QA still blocked by env vars.

### P0 — Accounts & access
- [x] **S10-AUTH-01** Password recovery — request + single-use token + expiry +
      reset + invalidate prior tokens + anti-enumeration + rate limit.
      - Delivered: `PasswordResetToken` (SHA-256 hash, 60m TTL); domain service;
        `POST /auth/password/forgot` + `POST /auth/password/reset`; Resend hook
        `PASSWORD_RESET_REQUESTED`; public UI `/recuperar-contrasena` +
        `/restablecer-contrasena`; OpenAPI + domain/HTTP tests.
      - Acceptance: same response for unknown email; expired token rejected;
        prior tokens invalid after success; throttle on request endpoint.
      - **QA (2026-12-11):** merged PR #17 → `qa`; migration
        `20261211190000_password_reset_token` applied on Neon QA (`snowy-rice`);
        deploy live on `spanish2go.omegon.com.ar`. Validated on QA: anti-enum
        200/`{ok:true}`, expired+reuse → 400, successful reset → login with new
        password, forgot rate limit → 429, pages `noindex`.
      - **Resend email delivery on QA still pending:** Vercel QA has
        `NOTIFICATIONS_ENABLED=false` and no `RESEND_API_KEY` /
        `RESEND_FROM_EMAIL`. Forgot still creates DB tokens; live inbox proof
        needs those vars enabled on project `academia` (Production).
- [x] **S10-AUTH-02** Account activation invites (student/teacher) — provision
      without emailing plaintext passwords; set-password link; expiry/resend.
      - Delivered: `AccountInvitationToken` (SHA-256, 7d TTL); invite service;
        create student/teacher without password → pending User + email
        `ACCOUNT_ACTIVATION_INVITED`; `POST /auth/invitations/accept` +
        `POST /auth/invitations/resend`; UI `/activar-cuenta`; admin forms
        make password optional; OpenAPI + domain/HTTP tests.
      - Depends: S10-AUTH-01 token patterns.
      - **QA (2026-12-11):** merged PR #19 → `qa`; migration
        `20261211200000_account_invitation_token` applied on Neon QA
        (`snowy-rice`); `/api/health` ok (configuration+database pass).
        Resend inbox proof still blocked by QA notification env (same as
        AUTH-01).
- [x] **S10-AUTH-03** Change password (current password check; security email;
      session policy after rotate).
      - Delivered: `POST /auth/password/change` (authenticated + rate limit);
        domain service verifies current password; `PASSWORD_CHANGED` notify;
        UI form on `/dashboard/settings` for all roles (nav link for
        STUDENT/TEACHER); session cookie kept valid (stateless JWT — #61);
        OpenAPI + domain/HTTP tests.
      - Depends: notify hook.
      - **QA (2026-12-11):** merged PR #20 → `qa` (with S10-TZ-01). Resend
        inbox proof still blocked by QA notification env.

### P0 — Timezones & meetings
- [x] **S10-TZ-01** User timezone — browser IANA detect + profile persist +
      manual edit + fallback `ACADEMY_TIMEZONE` /
      `America/Argentina/Buenos_Aires`.
      - Delivered: `User.timezone` (nullable IANA); `PATCH /auth/me/timezone`;
        login/`/auth/me` expose `user.timezone` + `academyTimezone`; settings
        form with browser detect + academy fallback; migration
        `20261211210000_user_timezone`; OpenAPI + HTTP tests.
      - **QA (2026-12-11):** PR #20; migration applied on Neon QA (`snowy-rice`);
        `/api/health` ok. Display still academy TZ until S10-TZ-02.
- [x] **S10-TZ-02** Display/scheduling in viewer TZ (calendar + class forms;
      keep UTC storage). Depends: S10-TZ-01.
      - Delivered: `useViewerTimezone`; calendar/class hubs/forms format and
        interpret wall times in `user.timezone ?? academyTimezone`; generation
        + calendar API civil bounds remain academy TZ.
- [x] **S10-MEET-01** Audit Google Meet/Zoom datetime + update/cancel/duplicate;
      fix only evidenced gaps. No RRULE.
      - Delivered: remove past-start block from `createLinkEvent` (Zoom calendar
        retry); matrix in `docs/audits/S10-AUDIT-01-EDGE-MATRIX.md`. Orphan
        remote-after-DB-fail deferred.

### P1 — Emails & notifications
- [x] **S10-MAIL-01** Audit publisher (dedupe, Resend failure isolation, env
      URLs, no real mail in local/QA unless flagged).
      - Delivered: failure isolation already OK; production config gate requires
        Resend keys **and** `APP_PUBLIC_URL` when `NOTIFICATIONS_ENABLED`.
        Dedupe deferred (no evidenced double-send bug).
- [x] **S10-MAIL-02** Missing events: class create/update/cancel; payment
      succeeded (student). Invite/recovery/`PASSWORD_CHANGED` templates exist
      in publisher defaults; still audit Resend delivery + admin template
      coverage on QA.
      - Delivered: `CLASS_CREATED` / `CLASS_UPDATED` / `CLASS_CANCELLED` /
        `PAYMENT_SUCCEEDED` types + hooks + default templates; class routes
        notify; `registerAfterPaymentSucceeded` emails student on ledger
        succeed (webhooks/manual/approve).

### P1 — Business-logic audit & regression
- [x] **S10-AUDIT-01** Edge-case matrix (deactivate teacher/student, cancel
      class+meeting, duplicate webhook, double enroll, concurrent class edit,
      Resend/Meet failure) → small fix tickets only where gaps proven.
      - Delivered: `docs/audits/S10-AUDIT-01-EDGE-MATRIX.md`; MEET past-retry
        fix shipped; deactivate cascade / concurrent PATCH / orphan remote
        documented as deferred.
- [x] **S10-TEST-01** Regression: auth invites/recovery, TZ conversion,
      meetings, notifications, enrollments, payments, permissions.
      - Covered by existing domain/HTTP suites cited in the edge matrix;
        TZ-02 covered by unit helpers + typecheck of viewer wiring.

### Acceptance (Stage 10 — incremental)
- [x] Stage 10 recorded in `TODO.md` with ordered tickets; first = S10-AUTH-01.
- [x] Planned routes in `ROUTE-MAP.md`.
- [x] **S10-AUTH-01** implemented and validated (domain + HTTP tests).
- [x] **S10-AUTH-01** merged to QA + Neon migration + API/UI edge checks on
      `spanish2go.omegon.com.ar` (Resend inbox proof blocked on QA env vars).
- [x] **S10-AUTH-02** implemented (domain + HTTP tests); migrate
      `20261211200000_account_invitation_token` on deploy.
- [x] **S10-AUTH-03** + **S10-TZ-01** merged PR #20 + Neon migrate.
- [x] **S10-TZ-02** / **S10-MEET-01** / **S10-MAIL-01..02** / **S10-AUDIT-01** /
      **S10-TEST-01** implemented (Resend live inbox still QA-env blocked).

**Boundary:** Stage 10 stays auth/TZ/meet/mail/audit. Do **not** fold Membership
Management into Stage 10 tickets. Stage 11 is separate (also separate from #56).

## Stage 11 — Membership Management & Student Reactivation — PLANNED

### Objective
Administrable membership catalog (Nivel Plata) with a single source of truth,
student “Mi membresía” inside a private dashboard, limited access for inactive
students, and reactivation only after a confirmed payment — without duplicating
catalogs or rewriting historical contracts.

### Product rules (locked for design)
- **Roles that administer plans:** `SUPER_ADMIN` + `DIRECTOR` only.
- **Student sidebar:** `Mi membresía` → current membership UI (keep visual design
  of existing Nivel Plata cards); catalog updates appear automatically.
- **Not public:** visitors without account → no access; TEACHER → no access
  (unless authorized later); active/inactive STUDENT → can consult; inactive
  STUDENT can contract to reactivate.
- **Inactive login:** limited space for membership + checkout only — must **not**
  unlock classes/materials until payment confirms reactivation.
- **Reactivation** is bound to real payment success, not plan selection alone.
- **Separation (see `docs/DECISIONS.md` #59):** Plan (catalog) ≠ Subscription
  (student contract) ≠ Payment (money movement) ≠ Access state.

### Audit snapshot (2026-12-11 → extended 2026-12-12, S11-MEM-01)
- **UI only:** `/dashboard/membership` + `apps/web/src/lib/membership-plans.ts`
  (hardcoded monthly/quarterly/annual EUR floats: 31 / 51.15 / 186). Local
  selection; no subscription API. Components under
  `apps/web/src/components/membership/*`.
- **Nav:** staff shell appends «Membresía» under Academia
  (`dashboard-shell.tsx`); `STUDENT_LINKS` / `TEACHER_LINKS` do **not** expose
  membership; any authenticated role can open the URL (no role gate on page).
- **No Prisma models** for MembershipPlan / Subscription (pre-MEM-02).
- **Finance:** reuse `Charge` snapshot + `Payment` / `PaymentSubmission` (#44).
  Do **not** overload Group `Enrollment`. `succeedPayment` today requires a
  teacher for `RevenueAllocation` — membership Charges must skip teacher
  allocation (#65).
- **Auth gap:** `auth-service` rejects `!user.isActive` on login and session
  reload — resolved by `Student.accessScope` (MEM-04, #66); commercial lapse
  never uses `User.isActive=false`.
- **Schema locked:** `docs/DECISIONS.md` #65 (`MembershipPlan`,
  `MembershipSubscription`, `Charge.subscriptionId`, academy-retained payments).

### Deliverables (when prioritized)
- Admin CRUD for plans: create/edit, activate/deactivate, prices, billing
  periods, discounts/savings, benefits, recommended flag, display order, copy.
- Student «Mi membresía» + limited inactive shell.
- Checkout → payment confirmation → reactivate access.
- Price/catalog history without mutating existing subscriptions (MEM-06 / P2).

### TODOs
- [x] **S11-MEM-01** Audit membership vs Finance/Charge/Payment + schema
      decision (#65) — **done 2026-12-12**.
- [~] **S11-MEM-02** Admin plans & prices API + Director/SuperAdmin UI — **P1**.
      Implemented 2026-12-12: Prisma `MembershipPlan` + `MembershipSubscription`
      (+ `Charge.subscriptionId`, unused until MEM-05), migration
      `20261212010000_membership_plans`, shared `membership.ts`, domain
      `domain/membership/` (lazy + `db:seed` default plans, create-if-missing),
      routes `/membership/*`, OpenAPI, web admin panel on `/dashboard/membership`
      (catalog-fed student cards, static fallback). Prices in minor-unit strings;
      SUPER_ADMIN+DIRECTOR mutate; ADMINISTRATIVE read-only.
      **Pending to close:** apply migration on QA/Neon (unpooled) + manual QA;
      benefits still a server constant. **Create-plan UI done (2026-12-14):**
      «Crear plan» form on the admin panel (SUPER_ADMIN/DIRECTOR; code, name,
      period, price, optional equivalent/savings/highlights/recommended; Spanish
      validation, list refresh on success).
- [x] **S11-MEM-03** Student sidebar «Mi membresía» wired to catalog API —
      **done 2026-12-12**. `STUDENT_LINKS` → «Mi membresía»; staff Academia →
      «Membresía»; TEACHER sin nav + mensaje en página; catálogo ya vía API
      (MEM-02).
- [~] **S11-MEM-04** Limited access for inactive students (authz + shell) — **P1**.
      Implemented 2026-12-12 (#66): `Student.accessScope` (`FULL` default |
      `MEMBERSHIP_ONLY`), migration `20261212120000_student_access_scope`,
      `SessionUser.accessScope` (server-derived; staff always FULL; no
      Subscription ≠ lapsed), central guard in `authenticate()` → 403
      `ACADEMIC_ACCESS_PAUSED` with allowlist (`/auth/*`, `/membership/catalog`,
      `/students/me/membership*`, `/notifications*`), staff-only
      `PATCH /students/:id/access-scope` (SUPER_ADMIN + DIRECTOR), web
      `AccessScopeGate` + limited nav + persistent alert. `User.isActive` unchanged.
      **Pending to close:** apply migration on QA/Neon (unpooled) + manual QA;
      MEM-05 must flip scope automatically (lapse → `MEMBERSHIP_ONLY`, Payment
      `SUCCEEDED` → `FULL`) and add `/students/me/membership*` routes.
- [~] **S11-MEM-05** Checkout + reactivation only after payment success — **P1**.
      Wire `Charge.subscriptionId`; skip teacher `RevenueAllocation`.
      **Done (2026-12-12, #65/#66):** `checkoutMembership` (PENDING_PAYMENT
      subscription with frozen price + OPEN `Charge.subscriptionId`, idempotent for
      the same plan, plan switch cancels the pending attempt unless a Payment is in
      flight), `succeedPayment` membership branch (no teacher / no
      `RevenueAllocation`; `SucceedPaymentResult.allocation` is `null`), activation
      `FinanceStore.activateMembershipForCharge` **inside the same DB transaction**
      → subscription `ACTIVE` + `Student.accessScope=FULL`, `ChargeRecord.subscriptionId`.
      Migration `20261212130000_charge_membership_commercial_unit` extends
      `charges_commercial_unit_check` so membership Charges (subscription + period)
      are valid commercial units.
      + `listCharges({subscriptionId})`, routes `GET /students/me/membership`,
      `POST /students/me/membership/checkout`,
      `POST /students/me/membership/charges/:chargeId/pay` (allowlisted for
      `MEMBERSHIP_ONLY`; the generic `/students/me/finance/**` pay stays blocked),
      `/dashboard/membership` student panel (Contratar / Reactivar / Continuar pago),
      domain helper `lapseSubscriptionToMembershipOnly` (no cron yet), tests
      (domain, HTTP, Prisma integration file — **needs a DB run in CI/QA**).
      **Pending to close:** QA validation with real Stripe test checkout + webhook
      (`?paid=1` return), run `membership-checkout.integration.test.ts` against
      Postgres, and the items below.
      - [~] **MEM-05b** Automatic lapse (period end / `PAST_DUE` → `EXPIRED` +
            `MEMBERSHIP_ONLY`). **Done (2026-12-12):** domain
            `lapseExpiredMemberships(ports, now)` (reuses
            `lapseSubscriptionToMembershipOnly`; idempotent, re-checks the period
            right before lapsing, per-row atomic in Prisma),
            `listSubscriptionsDueForLapse(now)` in the store (in-memory + Prisma),
            `POST /membership/subscriptions/lapse-expired` (SUPER_ADMIN + DIRECTOR,
            manual/ops trigger), domain + HTTP tests (+ Prisma integration case,
            **needs a DB run in CI/QA**). **Scheduler done in code (2026-12-14):**
            optional `MEMBERSHIP_LAPSE_CRON_SECRET` (>= 32 chars) + header
            `x-cron-secret` (timing-safe; scoped to this one route; unset secret →
            403) and `.github/workflows/membership-lapse.yml` (daily `15 6 * * *`
            UTC + `workflow_dispatch`; skips if secrets are missing). **Pending
            ops:** configure `MEMBERSHIP_LAPSE_API_URL` +
            `MEMBERSHIP_LAPSE_CRON_SECRET` (GitHub secrets) and the same
            `MEMBERSHIP_LAPSE_CRON_SECRET` on the API for QA and Prod separately
            (scheduled workflows only run from the default branch). **Still
            pending:** `PAST_DUE` transition + renewal charges (auto-renewal),
            notification to the student on lapse.
      - [~] **MEM-05c** Refund of a membership Payment. **Done (2026-12-12):**
            `confirmTotalRefund` branches on `charge.subscriptionId`: Refund +
            Payment → `REFUNDED` with **no** RevenueAllocation (`originalAllocation` /
            `reversalAllocation` are `null`); in the same transaction
            `FinanceStore.revokeMembershipForCharge` (→ domain
            `revokeSubscriptionOnPaymentRefunded`) sets the subscription to
            `CANCELLED` and `Student.accessScope=MEMBERSHIP_ONLY`; a failure rolls
            the refund back. Terminal (`CANCELLED`/`EXPIRED`) subscriptions are left
            untouched so an old refund never downgrades a re-subscribed student.
            Class/enrollment refunds unchanged (still require ORIGINAL + create
            REVERSAL). Domain tests + Prisma integration case (**needs a DB run in
            CI/QA**). **Pending:** enforce the 7-day refund policy (QUARTER/YEAR) —
            deliberately NOT enforced in the MVP (staff decide), no UI refund
            button for students; PSP-side refund call (the refund only records the
            ledger, as for class payments); notify the student.
      - [x] **MEM-05d** Manual transfer receipts for membership while
            `MEMBERSHIP_ONLY`. **Done (2026-12-14):** membership-only mirror of the
            student finance submissions under the allowlisted
            `/students/me/membership/submissions*` (list/create/receipt upload ·
            complete · download); only OWNED membership Charges (`subscriptionId`),
            anything else → 404. Reuses `createPaymentSubmission`, receipt storage
            and the staff notification. Creating/attaching never grants access:
            staff approve via the existing `POST /finance/submissions/:id/approve`
            → MANUAL Payment → `succeedPayment` → same activation as PSP pay. Web:
            `MembershipReceiptPanel` on `/dashboard/membership` next to the PSP CTA.
            HTTP + access-scope + web helper tests. **Pending:** no student-facing
            receipt download link in the UI; no email to the student on
            approve/reject beyond the existing payment-succeeded notice.
      - [x] Admin Finance DTOs expose `subscriptionId` on shared `chargeSchema` /
            `serializeCharge` (nullable FK; null for class/enrollment charges).
- [x] **S11-MEM-06** Plan/price change history & frozen contracts — **P2**.
      **Done (2026-12-14):** append-only `MembershipPlanRevision`
      (`membership_plan_revisions`, migration `20261214120000`; DB trigger blocks
      UPDATE/DELETE; backfills one initial row per existing plan). The store appends
      the NEW snapshot (name, billingPeriod, amount, currency, monthly equivalent,
      savings, highlights + `changedByUserId`) in the same transaction on plan create
      and on material price/copy updates only (flag/order/activation edits and no-ops
      are not logged). `GET /membership/plans/:id/history` (SUPER_ADMIN + DIRECTOR,
      newest first, minor-unit strings); no write route for history. Frozen
      `MembershipSubscription.frozen*` are never rewritten (tested in service, HTTP and
      integration suites). Web: «Historial de precios» table (fecha, precio, modificado
      por) in the admin panel with loading/empty/error. **Not built (by design):**
      PlanPrice as a second live price table, auto-renewal, pause self-service.
      **Pending:** history is not shown to ADMINISTRATIVE (read stays
      SUPER_ADMIN/DIRECTOR); no optional `reason/note` column; list endpoint is not
      paginated (small per-plan volume).

### Acceptance
- [x] Stage 11 recorded in `TODO.md` with ordered tickets; first = S11-MEM-01.
- [x] Planned routes in `ROUTE-MAP.md`.
- [x] Architecture decision #59 (Plan / Subscription / Payment / Access).
- [x] Audit snapshot extended; schema decision #65.
- [x] S11-MEM-01 closed — implementation may start at S11-MEM-02.
- [ ] Do not mix with Stage 10 leftovers or multi-director scopes (#56).

### Dependencies
- Stage 1 auth/session; Stage 6 Finance (Charge/Payment providers) for checkout.
- Existing Nivel Plata UI components (reuse visual language; replace hardcoded
  data source).
- Flip of `accessScope` on payment success is implemented in S11-MEM-05 (#66);
  the automatic lapse is available as an ops endpoint (MEM-05b) with a
  GitHub Action scheduler that still needs its secrets configured per env. Guard + manual PATCH exist
  since MEM-04.

## Organizational scopes (multi-director tracks) — PLANNED (docs only)

### Objective
Support one General Director plus track directors who operate teachers/students
(and groups/classes) inside a language-native scope, without splitting the
academy, database, Finance, or auth. Design locked in `docs/DECISIONS.md` #56.
**Do not start implementation until this slice is explicitly prioritized.**

### Deliverables (when prioritized)
- Scope model (track/ámbito) with membership on teachers, students, groups, and
  class sessions; no cross-scope assignments.
- General Director vs track-director visibility; backend scope checks on every
  relevant endpoint (not UI-only).
- Scope reassignment: General Director / SuperAdmin only.
- Finance for track directors: status-only DTOs (paid / unsettled, etc.) with
  **no amounts**; no ledger mutations; escalate inconsistencies to General
  Director (process first; optional in-app later).
- UI list/create/assign flows scoped; ROUTE-MAP statuses updated when shipped.
- Authorization / IDOR tests per scope.

### TODOs
- [ ] Persist scopes + FKs / backfill strategy for existing rows (#56).
- [ ] Director↔scope membership (General = all scopes).
- [ ] Domain rules: reject cross-scope teacher↔student assignment and related ops.
- [ ] HTTP: enforce scope on teachers, students, assignments, groups, classes
      (list + get + mutate).
- [ ] HTTP/UI: Finance status-only projection for track directors; block
      amount fields and finance write APIs.
- [ ] HTTP: scope reassignment endpoints gated to General Director / SuperAdmin.
- [ ] UI: track selectors, scoped directories, finance status panel copy.
- [ ] Tests: IDOR matrix across two tracks + General Director.
- [ ] Optional later: in-app “report inconsistency” flag/inbox for Sara.
- [ ] Update `ROUTE-MAP.md` route statuses from `[ ]` → `[x]` when validated.

### Acceptance criteria (documentation phase — current)
- [x] Product rules recorded in `docs/DECISIONS.md` #56.
- [x] This TODO section + planned routes in `ROUTE-MAP.md`.
- [ ] No production behavior change until implementation slice ships.

### Dependencies
- Existing Stage 1 bypass (#18) must be narrowed for track directors without
  breaking General Director / SuperAdmin.
- Single Finance model (#41 / #44) remains; only visibility is scoped/redacted.
- Effort band (orientative, 1 familiar dev): ~3–4 weeks for MVP of this slice
  (process-based escalation; no inconsistency inbox).

### Explicitly out of this slice
- Multi-academy / multi-tenant DB or auth.
- Per-track Finance ledgers or academy split settings.
- Track directors managing settlements, refunds, or seeing money amounts.

## Product backlog — Ampliaciones, Mejoras y Diseño — PLANNED (docs only)

Documentado 2026-12-14. **Solo backlog:** no implementar hasta priorización explícita.
Tickets nuevos usan prefijos `AMP-` / `MEJ-` / `UI-` (ampliaciones / mejoras / estilos).
Las prioridades y el orden de implementación son **propuestas** (modificables);
no son dependencias técnicas obligatorias salvo las relaciones listadas abajo.

### Clasificación

| Categoría | Tickets |
| --- | --- |
| Ampliaciones | AMP-01 … AMP-05 |
| Mejoras | MEJ-01, MEJ-02, MEJ-03a, MEJ-03b |
| Fixes | *(ninguno en esta tanda)* |
| Estilos y diseño | UI-01 |

### Prioridades propuestas (orientativas)

**Alta:** *(AMP-01, AMP-02, AMP-04, AMP-05, MEJ-01, MEJ-03a done)*  
**Media / siguiente:** **MEJ-02** → AMP-03 (resto descargas) → UI-01  
**Diferido:** MEJ-03b; marketing ADMINISTRATIVE; DOI / automatizaciones; vistas/comentarios blog  
 
**Ops promote/migrate:** DONE 2026-12-15 (PR #29 + Neon QA/PROD)

### Orden sugerido de implementación (propuesta, no gate)

1. **AMP-04** — Completar ABM de administrativos. **DONE (2026-12-14)**
2. **AMP-02 + MEJ-01** — Relación profesor↔niveles y filtros de asignación. **DONE (2026-12-14)**
3. **AMP-01** — Profesores auxiliares en cursos grupales. **DONE (2026-12-14)**
4. **AMP-05** — Selector de profesores (panel estudiante). **DONE (2026-12-14)**
5. **MEJ-03a** — Modal experiencia pública + locale preferido (1A). **DONE (2026-12-15)**
6. **MEJ-02** — CTAs auth públicos ¿estudiante? / ¿profe? → `/login`. ***(siguiente código)***
7. **AMP-03** — Resto de enlaces `.online` (píldoras/recursos gratuitos: **parcial DONE** 2026-12-15).
8. **UI-01** — Revisión visual con la directora.

### Dependencias documentadas

- **AMP-02 ↔ MEJ-01:** tratar en conjunto (niveles multi-select alimentan filtros
  de asignación compatibles).
- **AMP-05:** antes de implementar, auditar membresías (Stage 11), reservas/clases
  (Stage 4), cursos/grupos (Stage 3) y catálogo de profesores (Stage 2).
- **AMP-01:** revisar asignación actual Group→Teacher (1 principal) y el impacto
  en el revenue split vigente (#41: `academyPercentage` 40–90; teacher = 100 − academy).
  No asumir un split fijo 85/15 si la config de academia difiere.
- **AMP-03:** inventariar primero cada enlace `.online` y su contenido; no asumir
  la misma estrategia de integración para todos.

### Solapes / no duplicar

- **AMP-04** vs Stage 1 / auditoría **[PERM][P2] #55:** create + list/detail/PATCH
  y ficha HR ya figuran como hechos. AMP-04 cubre el **hueco restante** (baja /
  activo-inactivo / completar modificación si la UI aún no lo refleja) — verificar
  estado real antes de reabrir CRUD completo.
- **AMP-02** vs Stage 2 «Level field» (CEFR único en Teacher): AMP-02 **reemplaza**
  el dropdown de un solo nivel por relación **1 profesor → N niveles** (checkboxes).
- **AMP-01** vs Stage 3 Group→Teacher (un teacher actual): AMP-01 añade **auxiliares**
  sin eliminar el principal; historial de assignment sigue deferred.
- **AMP-05** vs Future backlog «Public teacher marketplace»: AMP-05 es **privado**
  (solo estudiantes autenticados, bajo membresía); el marketplace público sigue
  fuera de MVP y no se fusiona con este ticket.
- **UI-01** vs Stage 9 SEO/a11y audits y tokens provisionales (Stage 0): UI-01 es
  revisión de producto/diseño con la directora; no sustituye auditorías técnicas.

---

### Ampliaciones

- [x] **AMP-01** — Profesores auxiliares en cursos grupales — **P alta**. **DONE (2026-12-14)**
  - Join `group_auxiliary_teachers`; principal = `Group.teacherId` (#69).
  - API `GET|POST /groups/:id/auxiliaries`, `DELETE .../:teacherId`; max 5.
  - Ownership operativo (clases/asistencia/notas/materiales/hub) = principal OR
    auxiliar; finance freeze sigue solo en principal.
  - UI en `/dashboard/groups/[id]`.
  - **Diferido:** prorrateo del teacher share entre auxiliares.

- [x] **AMP-02** — Relación profesor ↔ niveles (multi-select) — **P alta**. **DONE (2026-12-14)**
  - DTO `levels[]` (CEFR); join `teacher_cefr_levels`; migración backfill desde
    `teachers.level` y drop de columna singular (#68).
  - UI create/edit: checkboxes CEFR; listado muestra niveles unidos.
  - OpenAPI-friendly Zod (sin `.transform`); orden/dedupe en stores.

- [~] **AMP-03** — Integración de contenido `.online` — **P media**. **parcial**
  - **DONE (2026-12-15):** hub `/pildoras-educativas` + fichas internas + CTA
    interno `#suscribirse` (MKT-01); copy scrapeado.
  - Pendiente: PDFs hospedados; inventariar **otros** enlaces `.online`
    (cursos legacy, podcast, etc.) y decidir página / embed / externo.
  - No asumir implementación uniforme; no rehacer Blabla2Go ya migrado.
  - Relacionado: orden sugerido paso 7; MKT-01/02/03 DONE (#72).

- [x] **AMP-04** — Completar ABM de administrativos — **P alta**. **DONE (2026-12-14)**
  - Alta/list/detail/PATCH + HR salario ya existían (#55).
  - Soft-deactivate: `DELETE /administratives/:id` (`users.update`; catálogo sin
    `users.delete`) → `isActive=false` en profile + User; idempotente.
  - Hard delete: `DELETE /administratives/:id/permanent` solo si ya inactivo
    (204); 409 si activo o FKs bloquean.
  - UI detalle: Desactivar (confirm) + Reactivar; si inactivo, **Borrar perfil**
    (modal «¿Estás seguro…?»).
  - OpenAPI registry paths; HTTP tests authz + login bloqueado tras baja + purge.
  - Relacionado: Stage 1 `/dashboard/administratives`.

- [x] **AMP-05** — Selector de profesores para estudiantes (panel privado) — **P alta**. **DONE (2026-12-14)**
  - UI bajo membresía en `/dashboard/membership` (`StudentTeacherPicker`).
  - API: `GET /students/me/teachers`, `GET|POST /students/me/teacher` (#70).
  - Solo STUDENT + FULL; MEMBERSHIP_ONLY ve copy de reactivación.
  - Catálogo: nombre, `levels`, availability, `avatarUrl`; MEJ-01.
  - Compra de clases 1:1 → AMP-06 (no este picker).
  - Distinto del Future backlog «Public teacher marketplace».

- [x] **AMP-06** — Clases privadas (compra 1:1 estudiante) — **P alta**. **DONE (2026-12-18)**
  - Avatar docente: `Teacher.avatarStorageKey` + upload intent/complete/DELETE.
  - Dominio: `TeacherPrivateOffer`, `TeacherAvailabilityWindow`,
    `PrivateClassBooking` + Charge/checkout + ClassSession scaffold (#73).
  - UI estudiante: `/dashboard/student/clases-privadas` wizard 3 pasos.
  - UI staff: ofertas + ventanas en `/dashboard/teachers/[id]`.
  - Packs N: diferido («Próximamente»); precio siempre desde Course.

---

### Mejoras

- [x] **MEJ-01** — Filtros de asignación estudiante↔profesor por niveles — **P alta**. **DONE (2026-12-14)**
  - API: `assignTeacherToStudent` exige
    `teacherLevelsIncludeStudent(teacher.levels, student.level)`.
  - UI `/dashboard/assignments`: selector de profesores filtrado por nivel del
    estudiante; mensaje vacío si no hay compatibles.

- [ ] **MEJ-02** — Accesos diferenciados en la interfaz pública — **P media**. ***(siguiente)***
  - Dos CTAs públicos: «¿Eres estudiante?» y «¿Eres profe?».
  - Destino propuesto: ambos → `/login` (un stack); hint opcional `?as=`.
  - Distinto de MEJ-03a (preferencia de experiencia/navegación, no auth).
  - Relacionado: Stage 10 AUTH; orden sugerido paso 6.

- [x] **MEJ-03a** — Experiencia pública estudiante/profesor + locale UI (1A) — **P alta**. **DONE (2026-12-15)**
  - Modal one-shot en `/` (banderas ES/EN/ZH/FR/IT/DE/PT/AR + dos CTAs;
    default ES). PR #28 → `dev`/`qa`/`main`.
  - Persistencia `localStorage` (`spanish2go-public-experience`); no reaparece
    salvo borrar historial/caché/storage. Preferencia ≠ rol/auth.
  - Modal traducido por locale; landing body sigue en español.
  - `HomeHeroPanel`: copy ES por audiencia (espacio docente vs aprendizaje).
  - Relacionado: MEJ-03b/c; MEJ-02.

- [x] **MEJ-03c** — Home/nav/píldoras por audiencia + «Próximamente» — **P alta**. **DONE (2026-12-18)**
  - `isAudienceVisible` + `homeSectionsForAudience` (`available|coming_soon`).
  - Estudiante: Formación docente / Blabla2Go / Cursos destacados →
    «Próximamente»; 1:1 «Clases individuales»; píldoras student.
  - Profesor: oferta completa; píldoras teacher.
  - `PublicExperienceProvider` en `PublicOfferShell`; docs #71.

- [ ] **MEJ-03b** — i18n real de la landing pública Spanish2Go (1C) — **diferido**.
  - Traducir contenidos/secciones públicas a EN/ZH/FR/IT/DE/PT/AR usando el
    locale preferido de MEJ-03a.
  - Gate de producto: después de director general / subdirectores
    (organizational scopes).
  - Relacionado: #71; no reabrir rutas legacy EN (#47).

---

### Fixes

*(Ningún fix nuevo en esta actualización documental.)*

---

### Estilos y diseño

- [ ] **UI-01** — Revisión visual general con la directora — **P media**.
  - Sesión de revisión de diseño (no cambios visuales presupuestos).
  - Alcance: imágenes en secciones, estilos generales, consistencia entre
    secciones, componentes a ajustar; **registrar observaciones** de la
    directora como input para tickets UI posteriores.
  - No sustituye auditorías SEO/a11y de Stage 9 ni el lockup de marca actual.
  - Relacionado: orden sugerido paso 8; AMP-03 / MEJ-02.

### Acceptance (fase documental — actual)
- [x] Tickets AMP-01…05, MEJ-01…02, UI-01 incorporados con IDs únicos.
- [x] MEJ-03a/MEJ-03b/MEJ-03c documentados (#71); MEJ-03a+c implementados.
- [x] Clasificación, prioridades propuestas, dependencias y orden sugerido
      documentados.
- [x] Solapes con Stage 1–3 / #55 / marketplace público explicitados (sin
      borrar historial previo).
- [x] AMP-04 implementado (soft-deactivate + UI).
- [x] Píldoras/recursos gratuitos: fichas internas + CTA subscribe (AMP-03 parcial).
- [x] MKT-01/02/03 Mailchimp-lite + blog público (#72).
- [x] AMP-06 clases privadas + avatar docente (#73).
- [ ] Siguiente código producto: **MEJ-02**.

## Go-live MVP week (PROD, sin marketing / sin packs N) — IN PROGRESS

Ops + product cutover. Marketing Mailchimp/blog y packs N **fuera**.  
Runbooks: `docs/GO_LIVE_MVP_WEEK.md` · **acciones tuyas:** `docs/audits/environment/OPS_PENDING_OWNER.md`.

### Ops (operator secrets — code ready)
- [x] Runbook Resend / DNS / MP-Stripe / Meet-Zoom / lapse cron (`docs/GO_LIVE_MVP_WEEK.md`).
- [x] `GET /notifications/email-status` + Settings UI status line (no secrets).
- [ ] **P0 dueño Ops:** Cablear Resend QA+PROD (`NOTIFICATIONS_ENABLED` + `RESEND_*`) + smoke inbox.
- [ ] **Martes:** DNS/TLS `spanish2go.online` + MP/Stripe LIVE webhooks + ensayo checkout.
- [x] Meet Conditions = URL manual (API Meet/Zoom Prod opcional / Próximamente).
- [x] `MEMBERSHIP_LAPSE_*` en Vercel PROD + GitHub (URL vercel.app hasta T4 martes).
- [x] P2 prep doc `P2_PROD_PREP.md` + `API_PUBLIC_URL` PROD=vercel.app; Meet manual confirmado.
- [ ] P2 Ops: snapshot Neon PROD &lt;24h pre-DNS + cargar keys LIVE MP/Stripe (sin webhooks canónicos aún).

### Product (código)
- [x] Alta staff existente + UI **Reenviar invitación** en ficha estudiante.
- [x] Registro público `/registro` + `StudentApplication` + bandeja approve/reject (#74).
- [x] Panel finanzas: tabs origen (membresía / clases / matrícula) + crear liquidación.
- [x] Labels de cargo con membresía / descripción clase privada.
- [x] Acceso clase + cancelación cobro (#75): tope 1 clase OPEN, paquete OPEN oculta meetingUrl, `classCancellationNoticeHours` (default 48), `studentName` en cargos admin.
- [x] `POST /finance/charges/:id/cancel` + botón **Anular** en `/dashboard/finance` (FIN-P1-01).
- [x] Smoke QA+PROD tras migraciones (registro/approve/finance settings; QA #75 gate/cancel).
- [x] Smoke reset password API QA (forgot anti-enum + reset + change; delivery mail = Resend).
- [x] Smoke IDOR student QA + PROD vercel.app.
- [x] Smoke MANUAL PROD vercel.app: clase 1:1 (allocation 40/60) + membresía → ACTIVE/FULL.

### Acceptance
- [ ] Alumno se da de alta por staff e invite por email (inbox real) — **bloqueado Resend**.
- [x] Solicitud pública → staff aprueba (API/UI path) en QA+PROD vercel.app; activación mail pendiente Resend.
- [x] Membresía + 1:1 MANUAL en Prod vercel.app (ensayo supervisado API); PSP LIVE = martes.
- [x] Meet URL manual funcional en clase (política Conditions).
- [x] Marketing **no** requerido en Prod esta semana.

### Auditoría / plan entornos
- [x] Entregables `docs/audits/environment/` — veredicto: **CONDITIONAL vercel.app** / **NOT READY canónico**.
- [x] Pre-martes ejecutado: #31→qa, #32→main, migrate QA+PROD, smokes, PSP TEST QA.
- [x] `OPS_PENDING_OWNER.md` — listado priorizado acciones Ops.
- [ ] Martes 22: `GO_LIVE_TUESDAY_RUNBOOK.md` (no adelantar DNS).

## ABM funcional — Super Admin local (2026-12-26)

Prueba de datos de test en Dev (`localhost:3000`), Super Admin. QA como
Directora queda para el lunes, después de alinear Neon QA. El ciclo
desactivar → listar inactivos → reactivar / borrar definitivo se cerró en la
misma fecha (decisión #77).

### Hecho
- [x] Stack local healthy; 47 migraciones aplicadas en `academia_dev`.
- [x] Login Super Admin local (API + UI).
- [x] Alta/edición/duplicado de curso, profesor, alumno y grupo; asignación e
      inscripción.
- [x] Curso online: crear con slug kebab-case + `accessMode` OPEN; LMS-03
      bloquea publicar sin descripción/módulo; publicar/despublicar/archivar;
      catálogo público oculta no publicados.
- [x] `DELETE` de alumno/profesor/curso/grupo/curso online = baja lógica
      (`isActive=false`); las filas siguen en DB; login de alumno/profesor
      inactivo → 401.
- [x] Primera pasada: alumno/profesor/curso/grupo solo tenían baja lógica.
      Después se agregó `DELETE …/permanent` solo si ya están inactivos
      (#77). Cursos online: pestañas y `DELETE …/permanent` en #78.
- [x] Primera pasada de UI: fichas con **Desactivar**. Después se agregaron
      filtro Activos/Inactivos, **Reactivar** y **Borrar definitivamente**.
- [x] Permisos ADMINISTRATIVE: sin grants el rol no crea alumnos (403); grant
      `students.create` habilita el alta; revoke vuelve a 403; el rol no
      cambia el split financiero (403). Grants locales restaurados a 0.

### Gaps descubiertos
- [x] **ABM-HARD-DELETE** — Tras desactivar, alumno/profesor/curso/grupo
      pueden borrarse en `DELETE …/permanent` (409 si hay historial).
      LMS-04 intacto (sin borrar módulo/lección sueltos). Decisión #77.
- [x] **LMS-ARCHIVE-LIST** — Cursos online: pestañas Borradores / Publicados /
      Archivados; Restaurar; borrar definitivo solo si archivado y sin
      historial. Decisión #78.
- [x] **ABM-REACTIVATE-UI** — Fichas inactivas muestran **Reactivar** y
      **Borrar definitivamente** con confirmación.
- [x] **ABM-DEACTIVATE-ENROLL** — Desactivar alumno o grupo da de baja las
      inscripciones activas.
- [x] Listados ABM separan **Activos** / **Inactivos**. El envío de campañas
      de mail queda fuera de este corte.
- [ ] **ABM-QA-DIRECTORA** — Lunes: `db:deploy` en Neon QA y repetir esta
      matriz como Directora en `spanish2go.omegon.com.ar`.
- [ ] Permisos locales del rol ADMINISTRATIVE están vacíos (0 grants). En QA
      la Directora debe otorgarlos antes de operar con personal
      administrativo.
- [ ] Campañas de mail / llamados sobre el directorio de inactivos (producto
      posterior; hoy solo la lista separada).

## Future backlog


These must remain visible in the roadmap but are not MVP:
- [ ] Native video.
- [ ] AI tutor.
- [ ] Gamification.
- [ ] Chat.
- [ ] Mobile app.
- [ ] Public teacher marketplace *(distinto de AMP-05: selector privado en panel estudiante)*.
- [ ] Automated payouts.
- [ ] Advanced CRM.
- [ ] Advanced certification.
- [x] Automated Zoom meeting provisioning (API lifecycle + `/zoom/status` + UI selector + Calendar sync).
- [ ] Advanced analytics.
- [ ] Organizational scopes / multi-director tracks (see dedicated section + #56).
- [ ] Product backlog AMP / MEJ / UI (see dedicated section — AMP-01…05, MEJ-01…02, UI-01).
