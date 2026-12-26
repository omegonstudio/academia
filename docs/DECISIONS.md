# Architecture decisions

Decisions taken during Stage 0, with the reasoning that justified them. Revisit a
decision by adding an entry; do not silently reverse one.

---

## 1. Stage 0 is greenfield, contrary to the brief

**Context.** `MASTER-PROMPT.md` stated that the work sat on an existing
repository, that Next.js and Node.js were already connected, and that existing
architecture should be reused rather than replaced. The audit found the
repository contained 7 tracked files: markdown documents and Cursor rules. No
code, no `package.json`, no database, no authentication.

**Decision.** Treat Stage 0 as greenfield and build the infrastructure from
nothing. Correct the brief instead of leaving the contradiction in place.

**Consequence.** The "audit existing X" and "do not duplicate existing
infrastructure" tasks were satisfiable trivially: there was nothing to preserve.
Every technology choice below is therefore an original decision, not an
adaptation.

---

## 2. npm workspaces monorepo, not two repositories

**Decision.** One repository with `apps/api`, `apps/web` and `packages/shared`.

**Why.** The frontend and backend must agree on the role enum, the login payload
and the session shape. A shared workspace package turns a disagreement into a
compile error. npm workspaces need no extra tooling — no pnpm, no Turborepo — and
`package-lock.json` covers the whole tree, so `npm ci` is reproducible.

**Cost.** Docker builds must copy the workspace manifests before installing, and
the shared package must be built before either app. Both are handled in the
Dockerfiles and CI.

---

## 3. Express 5, not Fastify or NestJS

**Decision.** Express 5 with Zod for validation.

**Why.** The requirement is input validation, consistent error handling and
server-side authorization — Express plus Zod covers all three in very little
code. Express 5 propagates async rejections to the error handler natively, which
removed the main historical reason to avoid it. NestJS would impose a large
framework for a Stage 0 with three endpoints. Fastify's schema validation would
duplicate what Zod already does in the shared package.

**Revisit if.** Throughput becomes a constraint, or the route count grows enough
that Nest's module system earns its overhead.

---

## 4. Prisma 7, pinned, with the `pg` driver adapter

**Decision.** Pin `prisma` and `@prisma/client` to exactly `7.10.0`.

**Why.** `npm view prisma version` reports `8.0.0-rc.14` — the `latest` tag
currently points at a release candidate. Shipping infrastructure on an RC is not
acceptable; `7.10.0` is the current stable release (`prev` tag).

**Notes on Prisma 7.** Three changes affect this repository:

- The datasource URL is no longer read from `schema.prisma`; it comes from
  `prisma7.config.ts`. That file loads the root `.env` explicitly, because the
  CLI runs with `apps/api` as its working directory.
- The `prisma-client` generator emits TypeScript into `src/generated/prisma`,
  compiled by our own `tsc`. It is gitignored and regenerated on every build.
  Verified to pass our full strict configuration.
- A driver adapter is required, so `@prisma/adapter-pg` supplies the connection.
  No native query-engine binary is downloaded.

---

## 5. The Prisma CLI is a runtime dependency

**Decision.** `prisma` and `dotenv` are `dependencies`, not `devDependencies`, in
`apps/api`.

**Why.** The container entrypoint runs `prisma migrate deploy` at startup —
LaQQ's proven pattern for a Compose-on-VPS deployment. With `npm ci --omit=dev`
in the runtime stage, a devDependency CLI would be absent.

**Alternative rejected.** A separate migration job or init container is cleaner
in orchestrators that support ordering primitives. It adds moving parts that
Compose does not need, and it can be introduced later without changing the
schema or the migrations.

---

## 6. scrypt from `node:crypto`, not argon2 or bcrypt

**Decision.** Password hashing uses `node:crypto`'s scrypt, storing the cost
parameters inside each hash as `scrypt$N$r$p$salt$key`.

**Why.** argon2 and bcrypt both pull a native module, which means a build
toolchain in the image and a recurring source of platform-specific breakage.
scrypt is a memory-hard KDF in the standard library, needs no dependency, and is
appropriate for password storage. Embedding the parameters allows raising the
cost later without invalidating existing hashes.

**Revisit if.** A compliance requirement names Argon2id specifically.

---

## 7. Session in an HttpOnly cookie, verified against the database each request

**Decision.** A JWT (HS256, `jose`) in an `HttpOnly`, `SameSite=Lax`, `Secure`
in production cookie. Every authenticated request reloads the user.

**Why.** The token being unreachable from JavaScript removes the entire class of
XSS token theft. LaQQ stores JWTs in `localStorage` encrypted with a key shipped
to the browser, which provides no real protection; that pattern was explicitly
not copied.

Reloading the user on each request is the important half: the role inside the
token is only a hint, so deactivating an account or changing a role takes effect
immediately rather than at token expiry. The cost is one indexed primary-key
lookup per request.

---

## 8. Browser reaches the API through a Next.js same-origin proxy

**Decision.** `/api/:path*` is handled by `apps/web/src/app/api/[...path]/route.ts`,
which forwards to `API_INTERNAL_URL` at request time. In production Compose the
API publishes no host port. On hosted DEV, Vercel runs **only** `apps/web` and
`API_INTERNAL_URL` is set manually to the separate API DEV base URL.

**Why.** Requests become same-origin, so the session cookie needs no
`SameSite=None`, no CORS configuration, and the API is not directly addressable
from the internet in the Compose topology. A Route Handler (not `next.config`
rewrites) is required so runtime-only environment variables can supply the
upstream URL. This mirrors LaQQ's Nginx-proxies-`/api` topology using the server
we already run.

**Consequence.** `CORS_ALLOWED_ORIGINS` exists and is wired into the Express
app, but is empty by default for the same-origin proxy topology. Unit coverage
for the CORS middleware itself is deferred until a deployment exposes the API on
its own hostname. On Vercel DEV, set `API_INTERNAL_URL` (server-only) to the
API DEV host; never put secrets or DB URLs on the web project.

---

## 9. Compose base file plus two overrides

**Decision.** `docker-compose.yml` (base) combined with either
`docker-compose.dev.yml` or `docker-compose.prod.yml`.

**Why.** The requirement was explicit separation *and* no unnecessary
duplication. Healthchecks, environment wiring and service topology are identical
between environments and are defined once; the overrides carry only real
differences. LaQQ duplicates two full compose files, which is how its two stacks
drifted apart.

**Isolation mechanism.** `COMPOSE_PROJECT_NAME` (`academia-dev` /
`academia-prod`) namespaces volumes and networks, so a dev command cannot reach
production data. `scripts/compose.sh` sets it, so it is not left to memory.

---

## 10. Least-privilege environment per service

**Decision.** Each service receives only the variables it needs. The web
container is never given `DATABASE_URL` or `AUTH_SECRET`.

**Why.** A compromised or merely buggy frontend cannot leak a credential it was
never handed. `env_file:` on every service would have been shorter and would have
given all three containers everything.

---

## 11. `/health` distinguishes configuration from database

**Decision.** `GET /health` returns 200/`ok` or 503/`degraded`, with separate
`configuration` and `database` checks, and no detail about either.

**Why.** An operator needs to tell "the database is down" from "this was deployed
misconfigured" without shell access. Both invariants come from
`evaluateConfiguration()`, the same function that makes the process refuse to
start in production — one definition, two consumers.

Configuration normally reports `pass` precisely because boot is strict. The field
is not decoration: it catches a process whose environment became invalid relative
to the production rules, and it makes the distinction visible in the contract.

---

## 12. Production secrets stay on the server, not in GitHub Secrets

**Decision.** GitHub Secrets hold only what is needed to reach the host
(`DEPLOY_SSH_KEY`, `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_PATH`). Application
secrets live in the server's `.env`.

**Why.** Application secrets never enter a CI runner or a workflow log, so a
compromised workflow cannot leak the database or, later, payment credentials.

**Cost.** The server `.env` is provisioned out of band and is not version
controlled, so it must be in a password manager — stated in
[BACKUP-RESTORE.md](BACKUP-RESTORE.md), since it is not in any backup.

---

## 13. Production deploy reuses the CI workflow as its gate

**Decision.** `production.yml` calls `ci.yml` via `workflow_call` and deploys
only after it passes.

**Why.** The alternatives are worse: duplicating the checks lets the two
definitions drift, and `workflow_run` triggers make the relationship implicit and
harder to reason about. A reusable workflow makes the gate explicit and keeps one
definition.

`concurrency` is set to never cancel a running deployment: interrupting a
migration is worse than queueing.

---

## 14. Provisional design tokens, contrast-verified

**Decision.** Centralised CSS custom properties in `apps/web/src/app/globals.css`
via Tailwind's `@theme`. No component hardcodes a colour.

**Why.** The repository contained no Omegon brand assets to reuse, and the rules
require centralising tokens rather than scattering values. Every pair was
contrast-checked against its intended background before being written down; the
ratios are recorded in [ACCESSIBILITY.md](ACCESSIBILITY.md).

**Explicitly provisional.** When official Omegon brand tokens exist they replace
these values in that one file, and the contrast check is re-run.

---

## 15. In-process login throttle

**Decision.** A fixed-window per-IP limit on `POST /auth/login`, in memory.

**Why.** Login is the only unauthenticated write endpoint, and leaving it
unthrottled invites credential stuffing. An in-memory counter needs no Redis and
no dependency.

**Known limit.** State is per process, so it does not hold across replicas. A
shared store is required before scaling the API beyond one container — recorded
in `TODO.md` under Stage 9, and in a comment at the implementation.

---

## 16. Containers build `DATABASE_URL` from parts instead of receiving it assembled

**Context.** Compose originally interpolated the password directly into a URL:
`postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@db:5432/...`. That failed in
production against a password generated the way `.env.example` recommends,
because `openssl rand -base64` emits `+`, `/` and `=`, which are all reserved in
a URI. Prisma rejected the result with `P1013: invalid port number`.

Probing `pg-connection-string` — the parser Prisma's driver adapter actually
uses — established which characters matter: `+`, `=`, `@` and `:` round-trip
correctly unencoded, `/` makes the URL unparseable, and a literal `%` is
misread because the parser percent-decodes. So the break is narrow but certain:
`openssl rand -base64` emits `/`, so the recommended way to generate a password
produces a broken URL roughly two times in three.

**Decision.** Compose passes the discrete `POSTGRES_*` variables. Each entrypoint
builds the URL with `docker/database-url.mjs`, which percent-encodes every
component with `encodeURIComponent` and validates the port.

**Why a script and not shell.** Correct percent-encoding in POSIX shell is
awkward, and the URL must never reach a log or a process listing — the entrypoint
captures the script's stdout into a variable and never echoes it.

**Escape hatch.** `DATABASE_URL_OVERRIDE` is passed through when set, for a
managed database whose connection string is issued by the provider. It is
accepted verbatim, so it must already be encoded.

**Related guard.** `describeDatabaseUrlProblem()` in `apps/api/src/config/env.ts`
rejects a malformed URL at boot, and `src/config/preflight.ts` runs before
migrations so a bad value fails immediately instead of after 30 connection
retries. It validates with `new URL` because that is what the driver's parser
does, and it deliberately accepts unencoded `+` and `=`: an over-strict check
would refuse a `DATABASE_URL_OVERRIDE` that works.

---

## 17. The web image sets its API address and binds all interfaces

**Context.** Two production-only defects, both invisible in development:

- `/api/health` returned 500 in production while working in dev. At the time,
  Next.js `rewrites()` destinations were serialized into the build output, so
  the standalone image — built without `API_INTERNAL_URL` — proxied `/api` to
  its own `localhost:4000`. `next dev` re-evaluates the config at startup, which
  is why development never showed it. The proxy later moved to a runtime Route
  Handler (decision 8); the image still sets `API_INTERNAL_URL` at runtime.
- The container never reported healthy despite serving traffic. The standalone
  server binds to `$HOSTNAME`, which Docker sets to the container ID; that
  resolves to one interface, so a `127.0.0.1` healthcheck could not connect.

**Decision.** `docker/web.Dockerfile` takes `API_INTERNAL_URL` as a build `ARG`
(defaulting to the Compose service name `http://api:4000`, stable across both
stacks), re-declares it in the runtime stage, and sets `ENV HOSTNAME=0.0.0.0`.
`docker-compose.prod.yml` passes the value through `build.args` and service env.

**Consequence.** Changing `NEXT_PUBLIC_APP_URL` still requires rebuilding the
web image. Changing only the API upstream address no longer does, as long as
the runtime env is updated. Both stacks name the service `api`, so the default
holds for the Compose deployment this repository describes.

**Lesson recorded.** Neither defect was reachable from the development stack or
from the acceptance checklist as written. The production stack is smoke-tested
explicitly — including with a password containing `+ / = : @` — because "dev
works" does not evidence a production claim.

---

## 18. Granular permissions: catalog + RolePermission; SUPER_ADMIN/DIRECTOR bypass

**Context.** Stage 1 needs module/action grants for ADMINISTRATIVE without
embedding a full ACL on every role. MASTER-PROMPT defines SUPER_ADMIN as
technical total access and DIRECTOR as operational total access; ADMINISTRATIVE
only gets what the Director assigns.

**Decision.** Persist a `Permission` catalog (`module` + `action`, unique) and
`RolePermission` links. Seed the catalog in the migration (no default grants).
Share the catalog in `@academia/shared`. Domain `hasPermission`:

- unknown (module, action) → deny;
- `SUPER_ADMIN` / `DIRECTOR` → allow for catalog pairs without reading grants;
- other roles → allow only when a `RolePermission` row exists.

**Why bypass instead of seeding every grant for Director.** Director's total
operational access is a product rule, not a row set that must stay in sync with
catalog growth. Grant rows remain the source of truth for ADMINISTRATIVE.

**Out of scope here.** HTTP `requirePermission`, Director assignment API/UI, and
mounting checks on every route.

---

## 19. ADMINISTRATIVE grants are role-scoped, managed by SUPER_ADMIN/DIRECTOR

**Context.** Product rule: Director controls Administrative permissions. Grants
are modelled as `RolePermission` rows for the `ADMINISTRATIVE` role, not per
user.

**Decision.** Expose configuration endpoints gated with
`requireRole('SUPER_ADMIN', 'DIRECTOR')`:

- `GET /permissions/catalog`
- `GET|POST|DELETE /roles/administrative/permissions`

Domain functions only mutate the ADMINISTRATIVE target. Catalog membership is
validated via shared Zod/`isCatalogPermission` before persistence. Grant and
revoke are idempotent.

**Still out of scope.** UI, permission-change audit trail, and mounting
`requirePermission` on academy feature routes.

---

## 20. `requirePermission` delegates to `hasPermission`

**Context.** Feature routes will need granular checks beyond `requireRole`.
Authorization must stay server-side and must not trust client-supplied
permission claims.

**Decision.** Add `requirePermission(store, module, action)` middleware that:

- requires `authenticate` to have set `req.user` (else 401);
- calls `hasPermission` with the server-resolved role (SUPER_ADMIN/DIRECTOR
  bypass; others need `RolePermission`);
- responds 403 when denied.

**Out of scope here.** Mounting on every academy route — the helper is ready;
wiring is a follow-up Stage 1 task.

---

## 21. Permission-management routes use `requirePermission`

**Context.** Catalog and ADMINISTRATIVE grant endpoints were gated only with
`requireRole('SUPER_ADMIN', 'DIRECTOR')`. Stage 1 now has `requirePermission`
and catalog pairs `permissions.read` / `permissions.update`.

**Decision.** Replace the role-only guard on those four routes:

- GET `/permissions/catalog` and GET `/roles/administrative/permissions` →
  `requirePermission(..., 'permissions', 'read')`
- POST/DELETE `/roles/administrative/permissions` →
  `requirePermission(..., 'permissions', 'update')`

SUPER_ADMIN/DIRECTOR still pass via `hasPermission` bypass. Callers without the
grant receive 403.

**Still out of scope.** Mounting on unrelated academy feature routes.

---

## 22. User provisioning gated by `users.create`

**Context.** Provision routes used `requireRole` only. Catalog includes
`users.create` for creating accounts.

**Decision.** Mount `requirePermission(..., 'users', 'create')` on
`POST /users/{directors,administratives,teachers,students}`. Keep
`requireRole('SUPER_ADMIN')` on directors so DIRECTOR cannot provision
DIRECTOR (bypass would otherwise allow it). Other provision routes rely on
the SUPER_ADMIN/DIRECTOR permission bypass; callers without `users.create`
receive 403.

**Still out of scope.** Non-provision academy feature routes.

---

## 23. Permission changes leave an append-only audit row

**Context.** MASTER-PROMPT asks for audit of important administrative actions.
GRANT/REVOKE of ADMINISTRATIVE permissions is the first mutation surface that
needs a durable trail.

**Decision.** Persist `PermissionChangeAudit` rows on successful POST/DELETE
`/roles/administrative/permissions`: actor from `req.user` (server session),
target role ADMINISTRATIVE, change type GRANT/REVOKE, module/action, and the
domain outcome (`created`/`exists`/`removed`/`missing`). Forbidden callers do
not create rows. No list UI in this increment.

**Still out of scope.** Audit of unrelated domain events; audit query API/UI.

---

## 24. Course → Group foundation without schedule as free text

**Context.** Stage 3 needs academic structure (Course / Group) before enrollments
and class scheduling. Product will later pick class times from a dropdown of
stable options (`ScheduleOption.id`), not free-text strings.

**Decision.** Persist `Course` and `Group` with `Group.courseId` (Restrict). Soft
delete via `isActive`. Do **not** store schedule labels on Course/Group. Leave
room for later nullable FKs (`teacherId`, `scheduleOptionId`) and Enrollment
without reshaping Course/Group. Permissions modules `courses` and `groups`
(read/create/update/delete) mirror the Student/Teacher catalog pattern.

**Still out of scope.** UI dashboards; ClassSession/calendar.
(ScheduleOption + Group→Teacher: #25; Enrollment: #26.)

---

## 25. ScheduleOption is a weekly slot catalog, not a class

**Context.** Groups need a stable schedule reference for a future UI dropdown
without building ClassSession/calendar yet.

**Decision.** Persist `ScheduleOption` with structured `day` (MONDAY…SUNDAY) and
`startTime`/`endTime` (`HH:mm`, no timezone). Public `label` is derived
(`Lunes 18:00–20:00`), not stored as source of truth. `Group.scheduleOptionId`
is an optional FK. Module `schedules` owns CRUD permissions. `Group.teacherId`
is an optional current teacher (assign/unassign via `/groups/:id/teacher` using
`groups.update`); TEACHER self-assign to a Group is allowed when permitted —
unlike Student→Teacher assignment.

**Still out of scope.** Recurrence, timezone, conflict detection, ClassSession,
schedule UI.

---

## 26. Enrollment max 15 uses row lock, not COUNT alone

**Context.** A Group may have at most 15 active students. A plain
`COUNT(*) < 15` then `INSERT` can race under concurrent enroll requests.

**Decision.** Persist `Enrollment` with `@@unique([groupId, studentId])` and
soft deactivate (`isActive`). Capacity is enforced inside a transaction that
`SELECT … FOR UPDATE` the Group row, then counts active enrollments and
creates/reactivates. Permissions reuse `groups.read` / `groups.update` (no
separate enrollments module). Independent of Student→Teacher assignment.

**Still out of scope.** Enrollment history UI; automatic Teacher assignment;
ClassSession.

---

## 27. Course.serviceType is the ClassSession duration source of truth

**Context.** Stage 4 must validate ClassSession lengths (1:1 → 60/90, Group →
120) without duplicating free-form minute rules across endpoints.

**Decision.** Persist `Course.serviceType` as one of `ONE_TO_ONE_60`,
`ONE_TO_ONE_90`, `GROUP_120`. `durationMinutes` is derived in shared/domain
(`COURSE_SERVICE_DURATION_MINUTES`), not stored. Groups inherit the rule via
`Group → Course`. Permissions reuse `courses.create` / `courses.update`. No
separate Service/Offering entity. Teacher-training remains a later Course
concern, not a new duration type here.

**Still out of scope.** ClassSession validation wiring beyond derivation map; UI.
(ClassSession entity: see #29.)

---

## 28. Course.courseType is orthogonal to serviceType

**Context.** The academy needs to mark teacher-training offerings without a
parallel `TeacherTrainingCourse` / `TeacherTrainingGroup` hierarchy.

**Decision.** Persist `Course.courseType` as `REGULAR` | `TEACHER_TRAINING`.
It does not affect duration; `serviceType` remains the only duration source of
truth. Groups inherit the educational purpose via `Group → Course` (no
`group.courseType` / `isTeacherTraining` duplication). No constraint forbids
`TEACHER_TRAINING` + `ONE_TO_ONE_*` until product defines one. Permissions stay
`courses.*` / `groups.*`.

**Still out of scope.** Certification, trainee workflow, mentors, UI filters.

---

## 29. ClassSession is a concrete Group occurrence

**Context.** Stage 4 needs a schedulable class instance without a calendar or
recurrence engine yet.

**Decision.** Persist `ClassSession` with `groupId`, `startAt`, `endAt`
(timestamptz). Duration is **not** stored as source of truth: `endAt` is
computed from `Group → Course.serviceType` via shared
`durationMinutesForServiceType`. Teacher and ScheduleOption are read from the
Group (no duplicated FKs). Creating a session requires an active Group with an
active `scheduleOptionId`; day/clock matching against ScheduleOption is deferred
until timezone policy exists. Module `classes` (incl. `delete`) owns CRUD.
Foundation writes still gate on `classes.*` grants. Read ownership for
Teacher/Student: #36.

**Still out of scope.** Attendance, notes. (Calendar UI: shipped Stage 4
`/dashboard/calendar`.)
(Timezone: #31. Weekly generation: #32. Conflict detection: #33.
Meeting URL: #35. Read ownership: #36.)

---

## 30. Weekly ClassSession generation blocked on academy timezone

**Context.** Generating `ClassSession` rows from `ScheduleOption` (`day` +
`HH:mm`) over a date range requires converting a local weekly slot into an
absolute `timestamptz` (`startAt`/`endAt`).

**Finding (at the time).** The codebase had **no** academy/business timezone
source of truth. ScheduleOption times were explicitly “no timezone” (#25).
ClassSession stores `timestamptz` (#29).

**Resolution.** Superseded by decision #31 (single academy IANA timezone via
configuration). Generation implemented in decision #32.

---

## 31. Single academy business timezone (IANA)

**Context.** Recurrence/generation needs a defined local zone to convert
`ScheduleOption` civil time into `ClassSession` timestamptz without inventing a
zone inside domain logic.

**Decision.** Academia has one business timezone, an IANA id from configuration
(`ACADEMY_TIMEZONE`, default `America/Argentina/Buenos_Aires`). Access via
`getAcademyBusinessConfig().businessTimezone`. Validation uses `Intl` (reject
offsets like `-03:00`; require Area/Location form). ScheduleOption remains
local academy time (no timezone column). ClassSession keeps absolute
`timestamptz`. No per-Group/Teacher/Student timezone in this increment.

**Still out of scope.** Multi-academy; user preference UI; timezone tables.
(Generation: see #32.)

---

## 32. Weekly ClassSession generation from ScheduleOption

**Context.** Stage 4 needs concrete `ClassSession` rows for a Group over a date
range without a calendar UI or RRULE engine.

**Decision.** `POST /groups/:id/classes/generate` accepts inclusive civil dates
`{ from, to }` (max 90 days). Matching weekdays use `ScheduleOption.day`; local
`startTime` converts via `getAcademyBusinessConfig().businessTimezone` to
`startAt`; `endAt` is `startAt` + `durationMinutesForServiceType(Course.serviceType)`
(not client duration; ScheduleOption `endTime` is catalog UX, not ClassSession
source of truth). Permission: existing `classes.create`. Idempotency:
`UNIQUE(groupId, startAt)` plus `createMany({ skipDuplicates: true })`. Soft-
deleted rows with the same key still block re-insert. Client cannot supply
duration, instants, teacher, schedule, or timezone.

**Still out of scope.** RRULE; overwriting soft-deleted sessions.
(Calendar UI: shipped Stage 4 `/dashboard/calendar`. Generate UI: shipped
`/dashboard/classes`.)
(Conflict detection: #33. Read ownership: #36.)

---

## 33. Teacher ClassSession conflict detection without denormalized teacherId

**Context.** Concrete sessions and weekly generation can double-book a Teacher
across Groups. Overlap rule: `existing.startAt < candidate.endAt AND
existing.endAt > candidate.startAt` (adjacent endpoints allowed).

**Decision.** Teacher remains `ClassSession → Group.teacherId` only — no
redundant `teacherId` on `ClassSession`. Overlap queries join through Group.
Only **active** sessions participate. Create and reschedule (`PATCH` startAt)
reject with domain conflict → HTTP 409. Generation **skips** conflicting
candidates (`conflictCount`) without mutating existing rows; duplicates stay
`skippedCount` via `UNIQUE(groupId, startAt)`.

**Concurrency.** PostgreSQL `EXCLUDE USING gist (teacher_id, tstzrange…)` would
need `teacher_id` on `class_sessions`. Instead: transaction +
`SELECT … FROM teachers WHERE id = $1 FOR UPDATE`, then check+write on the same
connection (same pattern as enrollment max-15). Documented limit: no GiST
exclusion without denormalization.

**Still out of scope.** Denormalized teacherId / GiST exclude; inactive-session
resurrection into overlaps. (Calendar UI: shipped Stage 4 `/dashboard/calendar`.)

---

## 34. Calendar read API (civil range → ClassSession startAt)

**Context.** `/dashboard/calendar` needs a stable read API before any UI.

**Decision.** `GET /classes/calendar?from&to` with civil dates interpreted in
`getAcademyBusinessConfig().businessTimezone` as half-open absolute window
`[from 00:00 local, dayAfter(to) 00:00 local)`. Include **active** sessions
whose `startAt` falls in that window. Response is a read model joining
`ClassSession → Group → Course` and `Group → Teacher` (no denormalized FKs, no
`CalendarEvent` table). Permission: existing `classes.read`. Max span: 93
inclusive civil days. Order: `startAt ASC, id ASC`. Index:
`(is_active, start_at)`.

**Still out of scope.** Advanced filters; pagination cursors; week/month grid
widgets; create/edit from calendar UI. (Ownership reads: #36. Calendar UI list:
`/dashboard/calendar`.)

---

## 35. ClassSession.meetingUrl is a manual external https link

**Context.** Teachers/ops need to attach Zoom/Meet/Teams (or similar) room links
without vendor APIs in the MVP.

**Decision.** Optional nullable `meetingUrl` on `ClassSession` (`VARCHAR(2048)`).
Validated as absolute **https** URL via shared `meetingUrlSchema` (rejects
`http`, `javascript:`, `data:`, `file:`). Create/PATCH/list/get/calendar expose
it; generation always inserts `null`. No Meeting entity, no provider adapters,
no inheritance from Group/Course/ScheduleOption.

**Still out of scope.** Automated provisioning; OAuth; link rotation/expiry.

---

## 36. ClassSession read ownership (Teacher / Student)

**Context.** `classes.read` alone is an administrative grant. Teachers and
students must see only their own live classes without a separate permission
module or denormalized ownership table.

**Decision.** Read routes (`GET /classes`, `GET /classes/:id`,
`GET /classes/calendar`) resolve access from the authenticated session:

- Caller with `classes.read` (incl. SUPER_ADMIN/DIRECTOR bypass) → unrestricted.
- `TEACHER` without that grant → sessions where `Group.teacherId` matches the
  Teacher profile for `user.id` (not Student→Teacher assignment).
- `STUDENT` without that grant → sessions where an **active** Enrollment exists
  for the Student profile on the session’s Group.
- Filtering happens in the store query (join / `EXISTS`), not post-fetch.

**Still out of scope.** Advanced calendar filters. (Write ownership: #40.
Attendance: #37.)

---

## 37. ClassSession Attendance (PRESENT/ABSENT)

**Context.** Stage 4 needs to record who attended a concrete class without a
notes module, reporting, or a new permission catalog surface.

**Decision.** Persist `Attendance` with `classSessionId`, `studentId`, `status`
(`PRESENT` | `ABSENT` only — no `JUSTIFIED` until product asks). Integrity:
`UNIQUE(classSessionId, studentId)`; races map to HTTP 409. No soft delete —
change `status`. Writes require an **active** Enrollment on
`ClassSession → Group` plus an active Student and active ClassSession. Unenroll
does **not** delete existing rows (historical retain) but blocks further
create/update. Reads reuse ClassSession ownership (#36); STUDENT lists are
filtered to self only. Writes reuse `classes.update` for admin/bypass; TEACHER
may write only when `Group.teacherId` matches the session Teacher (first
attendance-scoped write ownership — not general ClassSession write ownership).
Students never mutate attendance. No nested attendance on ClassSession list/get
payloads.

**Still out of scope.** JUSTIFIED; attendance.* permissions; enrollment history;
Student attendance history UX (Stage 7). (Class notes: #38. ClassSession write
ownership: #40. Attendance UI on ClassSession detail: shipped.)

---

## 38. ClassSession notes (simple text)

**Context.** Stage 4 needs private class notes without threading, authorship,
or a new permission module.

**Decision.** Persist `ClassNote` with `classSessionId` + `content`
(`VARCHAR(4000)`, trim, min 1). Multiple notes per session; order
`createdAt ASC, id ASC`. Hard delete (no soft delete). FK uses `ON DELETE
RESTRICT` like Attendance and other academic relations — ClassSession itself is
soft-deleted in the API, so Cascade is not the project convention. Auth mirrors
Attendance (#37): reads via ClassSession ownership (#36); writes via
`classes.update` or TEACHER of `Group.teacherId`; STUDENT read-only. URL
`:id` is the session; body never relocates a note. Cross-session `noteId` →
404.

**Still out of scope.** Author; versioning; rich text; notes.* permissions.
(Notes UI on ClassSession detail: shipped.)

---

## 39. Integration branch `dev` (main stays protected)

**Context.** Stage 0–1 landed on `feature/stage-0-foundation-infrastructure`
and were merged to `main` via PR. Later Stage 2–4 work accumulated on that same
feature branch as uncommitted progress, which is the wrong long-term shape:
`main` must stay promotion-only, and Stage work needs an integration surface.

**Decision.** Introduce `dev` as the sole integration branch. Flow:

`feature/stage-N-*` → PR → `dev` → (when Stage ready) PR → `main` → production.

Never commit product work directly to `main`. Archive
`feature/stage-0-foundation-infrastructure` as historical only — no new work.
Document the scheme in `docs/BRANCHING.md` and mirror it in
`docs/INFRASTRUCTURE.md`.

---

## 40. ClassSession write ownership (Teacher of Group)

**Context.** Read ownership (#36) and nested Attendance/Notes writes (#37/#38)
already scope Teachers via `Group.teacherId`. ClassSession
`POST`/`PATCH`/`DELETE` were still hard-gated on `classes.create|update|delete`
only, so group Teachers could not manage their own sessions without an admin
grant.

**Decision.** Resolve a write actor from the session:

- Caller with the matching `classes.*` grant (incl. SUPER_ADMIN/DIRECTOR bypass)
  → unrestricted admin actor.
- `TEACHER` without that grant → may mutate only when
  `ClassSession → Group.teacherId` matches their Teacher profile (same source as
  reads; not Student→Teacher assignment).
- `STUDENT` → never.
- Ownership is checked in the ClassSession domain on create/update/delete
  (re-checked under the teacher schedule lock). Client `teacherId` is ignored.
- `POST /groups/:id/classes/generate` stays `requirePermission(classes, create)`
  only — no Teacher ownership bypass for bulk generation.

**Still out of scope.** Teacher generate ownership; attendance/notes changes;
changing read rules. (ClassSession write UI + generate UI: `/dashboard/classes`.)

---

## 41. Academy revenue split is configurable (not a fixed 15/85 or 40/60)

**Context.** Product rules and `MASTER-PROMPT.md` originally fixed academy/
teacher shares at 15/85; later roadmap text drifted to a hardcoded 40/60. The
Director must be able to choose among a closed set of pairs, with a clear
default, without allowing inconsistent independent percentages. Finance
(payments, settlements, dashboards) is still not implemented.

**Decision.**

- Store a single **current** academy setting: `academyPercentage`.
- Allowed values only: `40 | 50 | 60 | 70 | 80 | 90` (extended 2026-10;
  previously `20 | 30 | 40 | 50`). Default: `40`.
- Teacher share is always derived: `teacherPercentage = 100 - academyPercentage`
  (pairs 40/60 … 90/10). Never two independent writable percentages.
- Frozen `RevenueAllocation.academyPercentage` may still hold legacy `20|30`
  from older payments; those rows are never rewritten.
- Who may **mutate** the setting: **SUPER_ADMIN** and **DIRECTOR** only.
  ADMINISTRATIVE, TEACHER and STUDENT cannot change it (role gate, not an
  Administrative grant).
- This is academy-wide **current** business configuration prepared for the
  Finance domain (Payments remain decoupled; money math still lives server-side
  when Stage 6 is implemented).

**Historical share — Freeze (adopted).**

When a financial operation must keep its historical split, the applicable
percentage is **frozen on that financial record**. Later changes to the
academy's current `academyPercentage` must **not** rewrite already-frozen
operations retrospectively.

This decides the principle (Freeze vs living config). It does **not** define
the exact lifecycle moment when freeze occurs (e.g. payment create vs settlement
close); that remains for Stage 6 implementation design when Finance models
exist.

**Still out of scope.** Payment records; settlements; finance UI; money
calculations; percentage history tables beyond the freeze-on-record principle;
Administrative grants for this setting; options outside 40–90 (except frozen legacy);
exact freeze trigger timing.

---

## 42. OpenAPI + Swagger UI behind the existing `/api` rewrite (cookie session)

**Context.** Stages 0–4 APIs are implemented and tested. Operators and
developers need a maintained contract surface and a Try-it-out UI without a
second auth mechanism. The browser already reaches the API through the Next.js
`/api/*` rewrite with an HttpOnly `academia_session` cookie.

**Decision.**

- Serve `GET /openapi.json` and Swagger UI at `/docs` from the Express API.
- Reach them as `/api/openapi.json` and `/api/docs` via the existing rewrite
  (no new Next routes required).
- Build the OpenAPI document in-process from `@academia/shared` Zod schemas
  (`z.toJSONSchema`, OpenAPI 3.0 target) plus an explicit paths map aligned with
  `ROUTE-MAP.md` and the mounted routers — not a parallel schema stack.
- Document auth as cookie `academia_session` only. Swagger uses
  `withCredentials` and same-origin `/api` server entry so Try it out reuses the
  existing session after login. No Bearer/JWT for docs.
- Gate with `API_DOCS_ENABLED`: explicit `true`/`false` wins; when unset,
  enabled outside production and **disabled in production** by default.
- Manual smoke + Insomnia import instructions live in `docs/API-SMOKE.md`.

**Still out of scope.** Generating docs from runtime route introspection
frameworks; public unauthenticated docs in production without an explicit
enable flag. (Materials endpoints are documented as of Stage 5B.)

---

## 43. Materials storage is S3-compatible (MinIO dev / Spaces prod)

**Context.** Stage 5 needs private file materials (PDF / image / audio) plus
external HTTPS links, attached to exactly one Course or ClassSession, with
Student entitlement and Teacher Group ownership. The API must not proxy
binaries; browsers upload/download against object storage.

**Decision.**

- Protocol: S3-compatible API. One adapter configured by endpoint — MinIO in
  development Compose, DigitalOcean Spaces in production (no code fork).
- Bucket is **private**. Downloads use short-lived signed GET URLs. No public
  permanent object URLs.
- Upload: create `Material` as `PENDING` → presigned PUT → `POST …/complete`
  verifies `head` + size + magic-byte MIME → `READY`. Students never see
  `PENDING`.
- Kinds: `FILE` | `LINK`. LINK is always `READY` with HTTPS `externalUrl` only.
- Association XOR: exactly one of `courseId` / `classSessionId` (DB CHECK +
  application validation).
- Soft delete: `isActive=false` via `materials.update` authorization; no
  `materials.delete` permission. Best-effort object delete after soft-delete;
  storage failure is logged and does not roll back inaccessibility.
- Limits (defaults): PDF 20 MB, IMAGE 5 MB, AUDIO 30 MB. Exact MIME allowlist
  (no SVG / video / octet-stream by default).
- Authz: `materials.read|create|update` for administrative path; TEACHER via
  `Group.teacherId` ownership; STUDENT via enrollment entitlement in DB queries.
- Optional `S3_PUBLIC_ENDPOINT`: Compose MinIO uses internal `S3_ENDPOINT`
  (`http://minio:9000`) for server ops and rewrites signed URLs to the published
  host port so browsers can PUT/GET. Spaces leaves it unset.

**Still out of scope.** Materials UI (5C); video; antivirus; queues; CDN;
automated orphan cleanup jobs.

---

## 44. Finance MVP model (Charge / Payment / Allocation / Settlement)

**Context.** Stage 6A closed the remaining product decisions needed before
implementing Finance. Decision #41 already fixed configurable
`academyPercentage`, derived teacher share, SUPER_ADMIN/DIRECTOR mutation, and
the Freeze principle. #41 left the exact freeze lifecycle moment open; this
decision closes that timing and the commercial model without changing #41.

**Decision.**

### Concepts
- **Charge** — student obligation (may exist before payment). Always explicit;
  snapshots `amountMinor` + `currency` at creation.
- **Payment** — money received (`PENDING` → `SUCCEEDED` / `FAILED` /
  `CANCELLED` / `REFUNDED`).
- **RevenueAllocation** — frozen academy/teacher split created when Payment
  becomes `SUCCEEDED` (the historical financial operation of #41).
- **TeacherSettlement** — period tracking of amount owed vs `MARKED_PAID`
  (`OPEN` | `MARKED_PAID`; `teacher`, `periodStart`, `periodEnd`,
  `totalTeacherAmountMinor`, `currency`, `markedPaidAt`, `note`).
  `RevenueAllocation.teacherAmountMinor` is accrued/assigned; Settlement is
  “owed / marked paid”. **No automated bank transfer in MVP.**

### Commercial unit (pricing unit)
- `ONE_TO_ONE_60` / `ONE_TO_ONE_90` → one Charge per **ClassSession**.
- `GROUP_120` → one Charge per **Enrollment** for a **calendar month** period.
  Group ClassSessions do **not** each create a Charge.
- Automatic Charge generation (Stage 6D): ONE_TO_ONE on ClassSession
  create/generate; GROUP_120 on enroll for the current academy-timezone month.
  Idempotent via partial unique indexes on `charges`.
- **Consistency (ClassSession/Enrollment stores vs Finance store):** academic
  write and Charge are **not** a single DB transaction today (separate domain
  stores). Strategy: post-commit best-effort `ensureAutoCharge*` after the
  authorized HTTP write; uniqueness in PostgreSQL makes retries safe; missing
  Charge (unpriced course / wrong service type / no enrollment) is a silent
  no-op so the academic operation still succeeds; admin `POST /finance/charges`
  remains as idempotent backfill.
- Creating a Charge copies the Course’s current list price into the Charge
  snapshot. Later Course price changes do not rewrite existing Charges.

### Course price
- One current price per Course: `amountMinor` + `currency` ∈ {`ARS`, `USD`, `EUR`}.
- No simultaneous multi-currency list prices; no FX; no separate price-history
  entity (the Charge snapshot is enough).

### Provider routing
- `ARS` → Mercado Pago; `USD` / `EUR` → Stripe; `MANUAL` for authorized
  administrative operations.
- `ARS`→Stripe and `USD`/`EUR`→Mercado Pago are **invalid** in MVP (no conversion).

### Cardinality
- MVP: **1 Payment → 1 Charge**. A Charge is `PAID` only when its Payment is
  `SUCCEEDED`.

### Freeze (extends #41 — closes trigger timing)
On `Payment.status → SUCCEEDED`, create an immutable `RevenueAllocation` with
at least: `academyPercentage`, `academyAmountMinor`, `teacherAmountMinor`,
`teacherId`, `studentId`, `amountMinor`, `currency`, plus the commercial FKs
from the Charge. Later changes to academy %, Course price, Group teacher, or
Course must **not** mutate existing allocations.

### Rounding (integers only; never floating point)
```
academyAmountMinor = floor(amountMinor * academyPercentage / 100)
teacherAmountMinor = amountMinor - academyAmountMinor
```
Guarantees `academyAmountMinor + teacherAmountMinor = amountMinor`.

### Refunds
- Total refund = MVP; partial refund = out of MVP; chargeback = future.
- Do not delete or destructively edit historical Allocation; record **Refund**
  + **reversal allocation** for traceability.

### Audit
- No `FinanceAuditLog` in MVP. Rely on immutable financial records, timestamps,
  `createdByUserId`, provider references, and `WebhookEvent`. Revisit only if
  Stage 6B discovers a concrete gap — then stop and report rather than adding
  it silently.

### Explicitly out of MVP
Automated teacher payouts; partial refunds; chargebacks; FX; invoices; taxes;
full accounting ledger; advanced reconciliation; N:M Payment↔Charge.

**Still out of scope for this decision.** Prisma shapes, migrations, HTTP
paths, provider SDKs, and Finance UI (Stage 6B API + domain; Stage 6C UI).


## 45. Student Finance Portal is session-scoped (curated DTOs)

**Decision:** Expose `GET /students/me/finance` as a curated aggregate for the
authenticated STUDENT. Identity is always `session → Student profile → Finance
rows`. Never accept a client `studentId` for authorization.

**Why:** Admin `GET /finance/charges|payments` already scopes STUDENT reads, but
also expose fields and related resources (e.g. allocations with
`academyPercentage`) that must not appear in the learner portal. A dedicated
hub endpoint returns only charges, payments, refunds (minimal), and a summary —
without split, settlements, or admin metadata (`createdByUserId`,
`idempotencyKey`).

**Checkout (same decision family):** `POST /students/me/finance/charges/:chargeId/pay`
starts a Payment PENDING for an owned OPEN Charge. Provider is
`providerForCurrency` (ARS→MP, USD/EUR→Stripe stubs). MANUAL remains admin-only.
Idempotency uses `student-checkout:{studentId}:{chargeId}` plus re-entry on
existing PENDING. SUCCEEDED + RevenueAllocation only via existing webhook stubs.

**Still out of scope (at #45; see #48 for live adapters):** student refunds,
student “mark as paid” UX.

---

## 46. Hosted DEV is Vercel Services (web + API) + Neon; PROD is DigitalOcean

**Decision.** Branch `dev` deploys a single Vercel project with **Services**:
`web` (`apps/web` / Next.js) and `api` (`apps/api` / Express on Fluid). Public
traffic goes only to `web`; `API_INTERNAL_URL` is injected via a **service
binding** so the existing same-origin `/api` proxy reaches the API without
exposing Express on the public internet. PostgreSQL DEV is **Neon** (Vercel
Marketplace). Object storage (`S3_*`) is optional on hosted DEV — when unset,
the API uses in-memory stubs (materials are non-functional until Spaces/S3 is
wired). Branch `main` remains the sole production path; production
infrastructure is DigitalOcean (Compose today; provision later). Local Docker
Compose (`academia-dev` / `academia-prod`) is unchanged.

**Why.** Enables a shareable hosted DEV without a separate API VPS, keeps cookie
sessions same-origin via the Next proxy, and still isolates DEV DB/secrets from
PROD. Matches `feature → PR → dev → validate → PR → main`.

**Consequence.** Root [`vercel.json`](../vercel.json) defines Services + the
binding. Operators set `NEXT_PUBLIC_APP_URL`, Neon `DATABASE_URL` /
`DATABASE_URL_UNPOOLED`, `AUTH_SECRET`, and bootstrap passwords on the Vercel
project; they do **not** hand-set `API_INTERNAL_URL` when the binding is active.
Prisma on Vercel uses `pg.Pool` + `attachDatabasePool`. Migrations use the
unpooled URL via `prisma7.config.ts`. DigitalOcean production deploy remains
documented and gated in `.github/workflows/production.yml`.

---

## 47. Notifications via Resend + in-app rows

**Decision.** Persist `notifications` rows for the recipient and best-effort email
through Resend. Triggers: user created, teacher assigned, class `meetingUrl` set.
Email failures never fail the originating HTTP mutation.

**Why.** Ops need both durable in-app history and email reach without coupling
domain rules to a mail vendor. Resend keeps credentials out of Git.

---

## 48. Live Mercado Pago / Stripe behind the existing provider port

**Decision.** When `MERCADOPAGO_*` / `STRIPE_*` are set, adapters call Preference /
Checkout Session APIs and verify webhooks when secrets are present. Empty
credentials keep stubs for local/CI. Production rejects sandbox-looking keys via
`evaluateConfiguration`.

**Mercado Pago (refined).** Checkout Pro Preferences store `external_reference =
chargeId` and optional `notification_url` from `API_PUBLIC_URL` (ngrok / public
API origin — not the web app URL). Webhook path
`POST|GET /finance/webhooks/mercado-pago` accepts native MP notifications,
validates `x-signature` when `MERCADOPAGO_WEBHOOK_SECRET` is set (required in
production if the access token is set), fetches `GET /v1/payments/{id}`, and only
then updates the ledger (amount, currency, reference). Body status alone is never
trusted. Idempotency: `WebhookEvent (provider, providerEventId)` + in-process lock
+ Payment transition guards. Test tokens prefer `sandbox_init_point`. Localhost
`back_urls` omit `auto_return` (MP rejects `auto_return` without a public success URL).

**Stripe (refined).** Checkout Sessions store `client_reference_id` /
`metadata.chargeId` = Charge id. Webhook path `POST /finance/webhooks/stripe`
accepts native Events (`checkout.session.completed` /
`async_payment_succeeded` / `expired` / `async_payment_failed`), validates
`stripe-signature` when `STRIPE_WEBHOOK_SECRET` is set, re-fetches
`GET /v1/checkout/sessions/{id}`, and only then updates the ledger (amount,
currency, reference). Body status alone is never trusted. Legacy inbox
`{ providerEventId, type, paymentId }` remains for CI/stubs and is blocked when
a live `STRIPE_SECRET_KEY` is configured. Local TEST: Stripe CLI
`stripe listen --forward-to http://localhost:4000/finance/webhooks/stripe`
(or ngrok → same path). Publishable key is optional (hosted Checkout redirect).

**Why.** Preserves the Payment Domain boundary while enabling go-live without
rewriting finance flows. MANUAL remains admin-only.

---

## 49. Meeting links: Google Meet + Zoom + optional Calendar link event

**Decision.** `ClassSession.meetingUrl` may be a manual https URL, Google Meet
(via Calendar conference), or Zoom (S2S OAuth). Meet and Zoom are XOR.

Google Meet lifecycle (when `GOOGLE_MEET_*` is set):
- **Create** — `createGoogleMeet: true` on POST/PATCH `/classes` creates a
  Calendar event with Meet, stores `meetingUrl` + `googleCalendarEventId`, and
  uses optional `meetingDescription` as the event description. Preflight rejects
  unconfigured Meet / past `startAt` **before** insert. If Calendar create fails
  **after** insert, POST returns **201** with `meetCreationFailed: true`; retry
  via PATCH `createGoogleMeet` (do not POST another class for the same slot).
- **Update** — PATCH `startAt` / `meetingDescription` with an existing
  `googleCalendarEventId` syncs Calendar (best-effort).
- **Delete** — `removeGoogleMeet` clears local Meet fields; Calendar DELETE is
  best-effort when an event id exists. Soft-delete / `isActive: false` same.

**Zoom** (when all `ZOOM_*` are set):
- Flags `createZoom` / `removeZoom`; persist `zoomMeetingId` + `meetingUrl`.
- POST Zoom failure after insert → **201** + `zoomCreationFailed: true`; retry PATCH.
- When Zoom succeeds and `GOOGLE_MEET_*` is also set, Academia creates a
  **Calendar link event** (no Hangouts Meet) via `createLinkEvent`, stores
  `googleCalendarEventId`, and puts the Zoom URL in description/location.
  Failure → **201** + `calendarSyncFailed: true` (Zoom kept). Retry Calendar
  via PATCH `createZoom` (does not mint a second Zoom meeting).
- Update/delete remote Zoom + Calendar are best-effort; local mutation wins.
- `removeZoom` clears Zoom fields and the linked Calendar event when present.
- Status: `GET /zoom/status` → `{ configured }` (no secrets).

**UI.** Create/edit class forms expose Meet / Zoom / manual / none; options
disabled when the matching status endpoint reports not configured. Students
cannot create classes or meetings.

---

## 47. Public Spanish2Go offer pages (beyond one-page landing)

**Context.** Fase 4 kept a one-page landing and folded legacy EN routes into
anchors. Recovering the Spanish2Go commercial offer requires crawlable sections
(profes no nativos, píldoras, mentorías, Blabla2Go, asesoría) with SEO metadata.

**Decision.** Add dedicated public routes under Spanish paths; keep `/cursos` as
the only LMS catalog (`GET /public/online-courses`, PUBLISHED only). Do not
restore `/about|/courses|/teachers|/contact`. Do not invent unavailable copy,
fake bookings, or auto-publish DRAFT Spanish2Go courses. Document recovered
offer text in `_research_out/spanish2go_migration/OFERTA_COMERCIAL_PUBLICA.md`.

**Consequence.** `publicRoutes` / sitemap expand; home links to section pages;
asesoría CTA uses public mailto/tel until booking is integrated.

---

## 50. Online course publish readiness (LMS-03)

**Context.** `publishOnlineCourse` previously set `status=PUBLISHED` with no
structural checks, so empty courses could appear in the public catalog. PATCH
`status=PUBLISHED` was an equivalent bypass.

**Decision.** Domain gate `assertOnlineCourseReadyToPublish` runs before any
transition to `PUBLISHED` (POST `/publish` and PATCH). Minimum rules without
schema changes:

- non-empty title and description;
- ≥1 active module;
- ≥1 active `PUBLISHED` lesson;
- every active `PUBLISHED` lesson must be teachable via valid asset content,
  active quiz with ≥1 question, or `acceptsSubmission`;
- every active asset on those lessons must be valid for its kind
  (TEXT body, LINK/VIDEO URL, DOCUMENT `READY`+storageKey).

OPEN and LINEAR share the same rules. Failed publish does not write status and
does not touch enrollments/progress. Messages are Spanish for admin UI.

**Consequence.** Existing PUBLISHED rows are untouched until republish; drafts
without description/structure cannot go live. Helpers/tests must seed
description + teachable published lessons.

---

## 51. Online module/lesson soft-delete integrity (LMS-04)

**Context.** Soft-deleting a module (`PATCH isActive: false`) did not cascade to
lessons. Student GET lesson / assets / quiz / submissions on OPEN courses only
checked `lesson.isActive`, so content under an inactive module remained
reachable by UUID. Admin PATCH required an active module, so restore was
impossible after soft-delete. Prisma uses `onDelete: Restrict`; hard-delete is
not the product path.

**Decision.** No schema change. Policy:

- Soft-delete only (`isActive`); never hard-delete modules/lessons/content/
  progress/submissions/quiz attempts.
- Do **not** cascade-write lesson `isActive` when deactivating a module (avoids
  losing the distinction between module hide vs individual lesson hide without
  new columns).
- Student-facing access requires **both** active module and active lesson
  (`requireActiveLessonInActiveModule`); inactive → NotFound.
- `listLessonOrderRefs` already excludes inactive modules (outline / LINEAR /
  progress).
- Restore = PATCH `isActive: true`. Admin PATCH allows inactive modules/lessons
  so restore works. Restoring a module re-exposes lessons that stayed active;
  individually deactivated lessons stay inactive.

**Consequence.** OPEN and LINEAR students cannot reach soft-deleted module
content. Historical academic rows remain. Cascade soft-delete of lessons (or
`deactivatedByModuleId`) would need a migration — deferred unless product
requires admin lesson lists under inactive modules to look empty.

---

## 52. Quiz admin upsert preserves attempts without versioning (LMS-05)

**Context.** Admin UI only edited one SINGLE_CHOICE question and called
`PUT …/quiz` which `deleteMany`’d all questions — destroying rich quizzes.
Student answers live in `OnlineQuizAttempt.answersJson` (FK to quiz, not
questions); scores survive question deletes but structure IDs in JSON become
orphans and accidental wipe is unacceptable.

**Decision.** No quiz versioning migration. Additive contract: optional
question/option `id` on upsert; `attemptCount` on admin DTO.

- `attemptCount === 0` → `mode: 'replace'` (full recreate, previous behavior).
- `attemptCount > 0` → `mode: 'preserve'`: update/create by id; **reject**
  deleting existing questions/options or changing question type. Title,
  prompts, points, correctness, reorder, and new questions remain allowed.
- Attempts rows are never deleted by upsert.

**Consequence.** Admins can maintain live quizzes safely; structural shrink
after first student attempt requires a future versioned-quiz design (new
migration) if product demands it.

---

## 53. Payment retries after FAILED/CANCELLED (history-preserving)

**Context.** `Payment.chargeId @unique` blocked a second attempt after a
FAILED/CANCELLED checkout, leaving OPEN charges without a Pay CTA. Product
requires retry while keeping every prior attempt, preventing double SUCCEEDED
ledger rows, and handling late PSP webhooks when a newer retry is already
PENDING. Partials remain out of scope.

**Decision.**

1. Drop the absolute unique on `payments.charge_id`. Add partial unique index
   `payments_one_live_per_charge_uidx` on `charge_id` WHERE
   `status IN ('PENDING','SUCCEEDED')` (migration
   `20261116190000_payment_retry_history`).
2. Domain still forbids partial amounts: one Charge → full-amount Payments only;
   at most one live attempt.
3. Checkout:
   - PENDING → resume same Payment + same idempotency key (T1).
   - FAILED/CANCELLED → new Payment with
     `student-checkout:{studentId}:{chargeId}:retry:{priorPaymentId}`
     (concurrent retries collapse on that key).
4. `succeedPayment` recovery: a late SUCCEEDED webhook for a FAILED/CANCELLED
   Payment may transition to SUCCEEDED only while Charge is OPEN and no sibling
   SUCCEEDED exists; any newer PENDING sibling is CANCELLED in the same
   transaction. Mercado Pago resolves Payment by `preference_id` when present.
5. UI: OPEN+FAILED → «Reintentar pago»; OPEN+CANCELLED → same CTA family.

**Consequence.** Attempt history is preserved; double ORIGINAL allocations are
blocked by Charge PAID + unique live index + succeed guards. Partials and
multi-SUCCEEDED remain forbidden. Operator risk if PSP captures money on an
orphaned preference without a recoverable webhook is documented for ops, not
solved by inventing a second Charge.

---

## 54. Three tiers: local Dev, Vercel QA, Vercel Prod (Neon); DO deferred

**Decision.** Replace the earlier “hosted DEV on `dev` + DigitalOcean Prod”
topology (#46) with:

| Tier | Branch | Host | Database | `ACADEMIA_ENV` |
| --- | --- | --- | --- | --- |
| Dev | `dev` | Local Compose | Postgres local | `local` |
| QA | `qa` | Vercel project `academia` (`spanish2go.omegon.com.ar`) | Neon QA | `qa` |
| Prod | `main` | Vercel project `academia-prod` (`spanish2go.online`) | Neon PROD | `production` |

Git flow: `feature/* → dev → qa → main`. Both Vercel projects use Services
(`web` + `api`) and `NODE_ENV=production` for Secure cookies. Live Stripe /
Mercado Pago key rules apply only when `ACADEMIA_ENV=production` so QA can use
sandbox credentials. DigitalOcean Compose + `production.yml` remain documented
as a **future** migration when free-tier limits require it — not the current
Prod host.

**Canonical domains (2026-12-07).** QA = `spanish2go.omegon.com.ar`; Prod =
`spanish2go.online`. Do not cross-attach domains between projects. `*.vercel.app`
aliases remain fallbacks during DNS/TLS cutover.

**Why.** Director validation needs a stable hosted QA without blocking local
development; Prod needs a custom domain and live providers on Vercel/Neon to
defer DO cost until necessary.

**Consequence.** Operators maintain two Neon databases and two Vercel projects.
Never cross QA/Prod URLs or secrets. Promote user-facing work only after QA
smoke. Fluid API continues to ship via CJS `server.cjs` bundle.

---

## 55. Per-teacher split override + administrative HR salary

**Context.** Academy-wide `academyPercentage` (#41) is insufficient when a
Director needs a special deal for one teacher (e.g. 20/80) without changing the
global default. Administrative staff also need a fixed salary on file for HR,
without entering Finance settlements yet.

**Decision.**

### Teacher override
- `Teacher.academyPercentageOverride` is nullable.
- Allowed override values = frozen set `{20,30,40,50,60,70,80,90}` (includes
  legacy 20|30). Academy-wide writable settings remain `{40…90}`.
- Effective % at payment succeed = `override ?? global`. Teacher share stays
  derived: `100 - academyPercentage`.
- Freeze unchanged: `RevenueAllocation` stores the effective % at SUCCEEDED;
  later override/global edits do not rewrite frozen rows.
- Mutating the override: **SUPER_ADMIN / DIRECTOR** only (even if another role
  has `teachers.update`).

### Administrative salary (HR only)
- New `AdministrativeProfile` 1:1 with `User` (role ADMINISTRATIVE): names +
  optional `salaryAmountMinor` + `salaryCurrency` (both null or both set).
- Exposed via `POST /users/administratives` (extended), `GET/PATCH /administratives`.
- Salary mutations: **SUPER_ADMIN / DIRECTOR** only.
- **Out of scope:** payroll, settlements, automatic payouts for administratives.

**Why.** Keeps global config simple, supports special teacher deals without a
parallel writable teacher %, and starts HR data for staff without inventing a
second Finance ledger.

---

## 56. Organizational scopes (tracks) under one academy — design only

**Context.** The academy wants an operating structure with one General Director
(Sara) and several track directors who manage Spanish teachers grouped by the
teacher’s native language (e.g. native Argentine Spanish; non-native Italian,
Chinese, US English). “Non-native” means the teacher teaches Spanish but their
L1 is the named language — not that they teach that language. Today `DIRECTOR`
is a flat operational bypass (#18) with no unit of ownership; multiple Director
accounts would each see and mutate the whole academy.

**Decision (product / architecture — not implemented yet).**

### Invariants (keep)
- **One academy**, **one database**, **one Finance ledger**, **one auth/session
  system**.
- Permissions and visibility are constrained by an **organizational scope**
  (track / ámbito), not by separate products or tenants.

### Inherited scope
- Teachers, students, groups, and class sessions **belong to a scope**.
- Assignments (teacher↔student and related operational links) are **forbidden
  across different scopes**.

### Backend security
- Scope is enforced on **every relevant API endpoint** (list filters +
  object-level checks). UI filtering alone is insufficient.

### Scope changes
- Only the **General Director** (and SuperAdmin as technical control) may
  reassign teachers or students between scopes. Track directors cannot move
  people across scopes.

### Role shape (intent)
- **General Director** — current Director-level operational access across all
  scopes, including full Finance (amounts + mutations).
- **Track director** — same academy, scoped visibility: manage teachers,
  students, groups, classes, and intra-scope assignments for their track; in
  Finance admin views see **payment/settlement status only** (student paid?
  teacher settled?) **without amounts**; must not succeed payments, refund,
  mark settlements paid, or change academy split settings; escalate financial
  inconsistencies to the General Director (in-app escalation is optional later;
  process is enough for MVP of this slice).

### Initial scopes (examples, not frozen codes until implementation)
- Native AR; non-native IT; non-native ZH; non-native EN-US (extensible).

**Why.** Matches how Spanish2Go wants to scale staffing without multi-tenant
complexity, while keeping money control centralized and preventing accidental
cross-track operations or amount leakage to track directors.

**Consequence / out of scope for this decision write-up.**
- No code, migrations, or route implementation in the commit that records this
  decision — tracked in `TODO.md` / `ROUTE-MAP.md` as planned work.
- Does not introduce a second academy, second DB, second Finance, or second
  auth stack.
- Exact persistence (`Track` table vs enum), whether `DIRECTOR` gains a
  membership flag vs a new role enum, and in-app inconsistency inbox are left
  to the implementation slice.

---

## 57. AdministrativeProfile migration uses mapped enum name `finance_currency`

**Context.** Migration `20261208181000_administrative_profile` referenced
`"FinanceCurrency"` in SQL. PostgreSQL only has the mapped type
`"finance_currency"` (`@@map` on `FinanceCurrency` in Prisma). `migrate deploy`
failed with `type "FinanceCurrency" does not exist` on Neon PROD (and would on
any fresh DB).

**Decision.** Correct the checked-in migration SQL to use `"finance_currency"`.
PROD was repaired with equivalent hotfix DDL + `prisma migrate resolve
--applied` before the repo fix landed; editing the migration file is safe
because that migration never succeeded via `migrate deploy` anywhere.

**Consequence.** Future `db:deploy` on QA/local empty DBs apply cleanly. Do not
re-run the broken SQL against PROD.

---

## 58. Password recovery tokens (S10-AUTH-01)

**Context.** Users need self-service password recovery without exposing whether
an email is registered (anti-enumeration) and without storing plaintext tokens.

**Decision.**
- Persist `PasswordResetToken` with **SHA-256 hash** of the opaque token only;
  never store the raw token.
- TTL **60 minutes**; request invalidates unused prior tokens for that user.
- `POST /auth/password/forgot` always returns the same 200 `{ ok: true }` body;
  email (`PASSWORD_RESET_REQUESTED` via notification publisher / Resend) only
  when the account exists and is active.
- `POST /auth/password/reset` consumes a single-use token; invalid/expired/used
  → generic 400.
- Rate limits: forgot **5 / 15m** per IP; reset **10 / 15m** per IP.
- Public UI: `/recuperar-contrasena`, `/restablecer-contrasena` (`noindex`).

**Consequence.** Invite activation (S10-AUTH-02) should reuse the same hashed
token + TTL + anti-enumeration patterns. Change-password (S10-AUTH-03) is a
separate authenticated flow.

---

## 59. Membership: Plan vs Subscription vs Payment vs Access (Stage 11)

**Context.** Nivel Plata membership UI exists as hardcoded frontend data
(`/dashboard/membership`, `membership-plans.ts`) with no API, no subscription
entity, and no admin catalog. Finance already has `Charge`/`Payment` with
immutable price snapshots (#44) for courses/enrollments/classes/online courses.
Inactive users cannot log in today (`auth-service` rejects `!isActive`), but
product needs inactive students to consult memberships and reactivate only after
paid checkout — without unlocking classes/materials early.

**Decision (architecture — Stage 11; not implemented yet).**
Keep a **single administrable catalog**; separate clearly:

| Concept | Meaning |
| --- | --- |
| **Plan** | What Academia offers and the current list price (billing period, discounts/savings copy, benefits, recommended, display order, active flag). |
| **Subscription** | What each student contracted (plan id + **frozen** price/period/benefits applicable to that contract). |
| **Payment** | Money movement / confirmation for that obligation (reuse Payment Domain → providers; do not trust UI selection alone). |
| **Access state** | Whether the student may use classes/materials; reactivation flips only after **payment success**. |

Rules:
- Admin catalog edits must **not** rewrite historical subscriptions.
- Do **not** duplicate catalogs (one source of truth for “current plans”).
- Do **not** reuse Group `Enrollment` as commercial membership.
- Prefer extending Finance snapshot patterns rather than inventing a second money
  ledger.
- Page is **private** (no public membership route). SUPER_ADMIN + DIRECTOR
  administer; STUDENT consults; TEACHER out of scope unless later authorized.
- Stage 11 stays separate from Stage 10 and from multi-director scopes (#56).

**Consequence.** First implementation ticket is **S11-MEM-01** (audit/schema).
S11-MEM-04 must define a limited inactive-session policy before reactivation UX
can ship. Exact tables/DTOs are left to S11-MEM-01.

---

## 60. Account activation invites (S10-AUTH-02)

**Context.** Creating students/teachers previously required an admin-chosen
password. Product wants provision without sharing plaintext passwords: email a
set-password link instead.

**Decision.**
- Persist `AccountInvitationToken` (SHA-256 hash only; **7-day** TTL).
- Creating a new STUDENT/TEACHER **without** `password` creates a User with
  `isActive=false` + placeholder password hash, keeps the profile `isActive` as
  requested, and emails `ACCOUNT_ACTIVATION_INVITED` with `/activar-cuenta?token=`.
- Creating **with** password keeps the ready-to-login path + `USER_CREATED`.
- `POST /auth/invitations/accept` sets password, activates the user, single-use.
- `POST /auth/invitations/resend` for pending STUDENT/TEACHER when the actor has
  `students.create`, `teachers.create`, or `users.create`.
- Separate table from password-reset tokens (same hashing pattern as #58).

**Consequence.** Inactive invitees cannot use password recovery until activated.
Apply migration `20261211200000_account_invitation_token` on QA/Prod deploy.

---

## 61. Authenticated password change keeps the current session (S10-AUTH-03)

**Context.** After rotating a password, products often revoke other sessions.
Academia uses a **stateless signed session cookie** (no server-side session store
and no password-version claim in the JWT).

**Decision.**
- `POST /auth/password/change` requires a valid session, verifies
  `currentPassword`, rejects identical `newPassword`, updates the hash, and
  emails `PASSWORD_CHANGED`.
- The **caller’s session cookie remains valid** until natural expiry/logout.
- Rate limit **10 / 15m** per IP.
- UI lives on `/dashboard/settings` for every authenticated role (STUDENT and
  TEACHER also get a Configuración nav link).

**Consequence.** Compromised devices that already hold a valid cookie are not
revoked by a password change until cookie TTL ends. Multi-device revocation
needs a session store or password-version claim — deferred.

---

## 62. Per-user IANA timezone preference (S10-TZ-01)

**Context.** Academy scheduling already uses `ACADEMY_TIMEZONE`. International
students/teachers need a personal display preference without rewriting stored
`timestamptz` values.

**Decision.**
- Nullable `User.timezone` (IANA `Area/Location` only; validated with shared
  `ianaTimeZoneSchema`).
- `null` means “use academy fallback” (`ACADEMY_TIMEZONE`).
- `PATCH /auth/me/timezone` updates self only; login and `GET /auth/me` return
  `user.timezone` plus `academyTimezone`.
- UI on `/dashboard/settings` detects browser IANA and allows manual override.
- Calendar/class **display** in viewer TZ is deferred to S10-TZ-02.

**Consequence.** Until TZ-02, calendars still render in academy TZ even if the
user saved a preference. Apply migration `20261211210000_user_timezone` on
QA/Prod deploy.

---

## 63. Viewer timezone is display/form only (S10-TZ-02)

**Context.** Users now store an IANA preference (#62). Calendar generation and
civil API bounds must stay on academy business TZ (#31).

**Decision.**
- UI display + class create/edit wall-clock interpretation use
  `user.timezone ?? academyTimezone` (`useViewerTimezone`).
- `ClassSession.startAt` remains UTC timestamptz.
- Group generation + `GET /classes/calendar?from&to` keep academy civil TZ.

**Consequence.** Near midnight, a viewer in another zone may see events under a
different civil day than the academy calendar query window — acceptable until a
later ticket changes API bounds.

---

## 64. Zoom calendar retry must allow past link events (S10-MEET-01)

**Context.** After Zoom create succeeds, Calendar `createLinkEvent` can fail;
PATCH retry must attach the event even if `startAt` has already passed.

**Decision.** Keep `assertMeetingStartNotInPast` on `createMeeting` only; do
**not** apply it in `createLinkEvent`.

**Consequence.** Retry path matches DECISIONS #49 recovery; new Meet creates
still reject past starts.

---

## 65. Membership schema (S11-MEM-01) — Plan / Subscription / Charge link

**Context.** Decision #59 fixed Plan ≠ Subscription ≠ Payment ≠ Access but left
tables/DTOs to S11-MEM-01. Audit (2026-12-12) confirmed: UI-only
`membership-plans.ts` (EUR float prices), no Prisma models, Finance
`Charge`/`Payment` reusable with price freeze (#44), `Enrollment` must not be
overloaded, `succeedPayment` today **requires** a teacher for
`RevenueAllocation`, and `auth-service` hard-denies `!User.isActive` (blocks
limited inactive shell until S11-MEM-04).

**Decision.**

### Tables (MVP)

1. **`MembershipPlan`** — live administrable catalog (single source of truth).
   - `code` unique (`monthly` | `quarterly` | `annual` initially), `name`,
     `billingPeriod` (`MONTH` | `QUARTER` | `YEAR`).
   - Embedded list price: `amountMinor` + `FinanceCurrency` (mutable).
   - Display: `monthlyEquivalentMinor?`, `savingsPercent?`, `highlights` (JSON
     string[]), `isRecommended`, `sortOrder`, `isActive`.
   - **No** separate `PlanPrice` history table in MVP; S11-MEM-06 may add later.
   - Shared benefits / pause-copy: optional `MembershipCatalogSettings`
     singleton (or seed constants server-side) — frontend must not own prices.

2. **`MembershipSubscription`** — student contract with **frozen** fields at
   checkout (`frozenPlanCode/Name/BillingPeriod/AmountMinor/Currency/Highlights/
   Benefits`), `status` (`PENDING_PAYMENT` | `ACTIVE` | `PAST_DUE` | `PAUSED` |
   `CANCELLED` | `EXPIRED`), `currentPeriodStart/End`, pause/cancel timestamps,
   `activatedAt` when Payment succeeds.
   - At most one non-terminal subscription per student (domain + partial unique).

3. **`Charge.subscriptionId`** (nullable FK) + create kind `MEMBERSHIP_PERIOD`.
   Reuse existing `Payment` / `PaymentSubmission` / webhooks. Snapshot Charge
   amount from frozen subscription (or current plan price on first contract).

### Explicit non-goals / reuse rules

- Do **not** reuse Group `Enrollment` as commercial membership.
- Do **not** invent a second money ledger.
- Admin catalog edits must **not** mutate existing Subscriptions or Charges.
- Prices end-to-end in **minor units** (drop UI float euros as source of truth).

### RevenueAllocation for membership

Membership is an **academy-retained** catalog product (no assigned teacher).
`succeedPayment` for Charges with `subscriptionId` set must **not** require
`resolveTeacherIdForCharge` and must **not** create a teacher
`RevenueAllocation` in MVP. Revisit only if product later splits membership
revenue with teachers.

### Access / auth (design locked for later tickets; not implemented here)

- **Academic access** is derived: activated account + Student active +
  Subscription `ACTIVE` (and in-period). Selection UI alone never grants access.
- **S11-MEM-04 preference:** keep `User.isActive=false` for bans / soft-delete /
  pending invites; commercial lapse uses `accessScope: FULL | MEMBERSHIP_ONLY`
  (or equivalent) with `User.isActive=true` after first activation — exact
  middleware lands in MEM-04.
- Reactivation (MEM-05): only on Payment `SUCCEEDED` (or approved Submission →
  succeed) for a membership Charge.

### Authorization surface

- Mutate plans: **SUPER_ADMIN + DIRECTOR** only.
- ADMINISTRATIVE: may see staff membership nav / read-only catalog; **no** plan
  mutations unless a future Administrative grant is added.
- TEACHER: no membership admin or student-contract APIs (#59).
- STUDENT: catalog + own subscription/checkout (MEM-03/05).

### Pause / renewal (scope)

- Schema may store `PAUSED` / `pausedUntil`; self-service pause/cancel APIs and
  auto-renewal are **not** required for MEM-02. MVP checkout is manual per cycle
  until MEM-05 (+ later renewal ticket).

**Consequence.** S11-MEM-02 implements Plan CRUD + seed from current Nivel Plata
numbers + admin UI. Subscription/Charge wiring starts with MEM-05 (after MEM-04
auth policy). Open product copy (7-day refund, legacy price after cancel) stays
server-enforced only when those flows ship.

### S11-MEM-02 implementation notes (2026-12-12)

- Money is exposed as minor-unit **strings** (same as Finance DTOs); the web
  edits decimal text and converts with exact string math.
- Benefits are a **server constant** (`MEMBERSHIP_BENEFITS`), returned by
  `GET /membership/catalog`; no `MembershipCatalogSettings` singleton yet.
- Default plans are created **only when their `code` is missing** (lazy once
  per process + `db:seed`), so restarts never overwrite admin edits.
- `code` and `billingPeriod` are immutable after create. At most one plan is
  `isRecommended` (domain clears the others; partial unique index in DB). An
  inactive plan cannot be recommended; the last active plan cannot be
  deactivated. MONTH plans cannot carry monthly-equivalent/savings.
- `ADMINISTRATIVE` reads `/membership/plans*` by role (no permission module
  yet); mutations remain SUPER_ADMIN + DIRECTOR only.

---

## 66. Student commercial access scope (S11-MEM-04)

**Context.** #65 locked that a commercially lapsed student must reach a limited
shell (membership + checkout only), but `User.isActive=false` already means ban,
soft-delete or pending invite (#60) and hard-denies login/session reload. Reusing
it for commercial lapse would also lock the student out of checkout.

**Decision.**

- New enum `StudentAccessScope` (`FULL` | `MEMBERSHIP_ONLY`) and column
  `Student.accessScope` (`students.access_scope`, **default `FULL`**; migration
  `20261212120000_student_access_scope`, additive). `User.isActive` is untouched
  and keeps its meaning; inactive users still cannot log in.
- `SessionUser.accessScope` (shared zod) is **server-derived** on login and on
  every request reload (`auth-service`): non-STUDENT → always `FULL`; STUDENT →
  `Student.accessScope`; STUDENT without a Student row → `FULL`. A missing
  `MembershipSubscription` never implies `MEMBERSHIP_ONLY` — students who pay per
  class today must not be locked out. MEM-05 will flip the column (lapse →
  `MEMBERSHIP_ONLY`; Payment `SUCCEEDED` → `FULL`).
- **Enforcement is central**: `authenticate()` rejects a `MEMBERSHIP_ONLY`
  student with `403 { code: 'ACADEMIC_ACCESS_PAUSED' }` for every path outside an
  allowlist (`http/middleware/access-scope.ts`), so new academic routes are
  blocked by default. Allowlist: `/auth/*` (me, timezone, password, logout),
  `GET /membership/catalog`, `/students/me/membership*` (stub for MEM-05
  checkout), `/notifications*` (own rows only). Everything else — `/students/me*`
  hub, finance, materials, attendance, online courses, classes — is blocked.
- Staff-only `PATCH /students/:id/access-scope` (**SUPER_ADMIN + DIRECTOR**,
  role-checked server-side) flips the scope for QA/support until MEM-05 automates
  it. ADMINISTRATIVE/TEACHER/STUDENT → 403.
- Web: `AccessScopeGate` (dashboard layout) redirects a `MEMBERSHIP_ONLY` student
  from any route except `/dashboard/membership` and `/dashboard/settings`; the
  sidebar shows only «Mi membresía» + «Configuración»; the membership page shows a
  persistent text alert («Acceso académico pausado…», not color-only,
  `role="alert"`). The API remains the authority.

**Consequence.** S11-MEM-04 is `[~]`: the access boundary exists and is tested,
but nothing sets `MEMBERSHIP_ONLY` automatically yet. MEM-05 owns the
lapse/reactivation transitions, checkout, and `/students/me/membership*` routes.

### S11-MEM-05 implementation notes (#65 / #66, 2026-12-12)

- Membership `Charge` rows carry `subscriptionId` and no course/group/enrollment/
  session; `succeedPayment` skips `resolveTeacherIdForCharge` and
  `createAllocation` for them (option b of #65) and returns `allocation: null`.
- Activation runs **inside** the `succeedPayment` transaction via
  `FinanceStore.activateMembershipForCharge` (subscription → `ACTIVE`,
  `Student.accessScope=FULL`); if it throws, the Payment/Charge roll back. Period =
  payment time + billing period (a renewal while ACTIVE extends from the current end).
- Checkout never touches `accessScope`. Same plan while `PENDING_PAYMENT` is
  idempotent; another plan cancels the pending attempt (and its OPEN charge) unless a
  Payment is PENDING/SUCCEEDED. ACTIVE/PAUSED → 409; PAST_DUE only resumes the same
  plan's OPEN charge.
- `/students/me/finance/**` stays blocked for `MEMBERSHIP_ONLY`, so payment uses
  `POST /students/me/membership/charges/:chargeId/pay`, restricted to the caller's
  membership Charges; PSP return URLs point to `/dashboard/membership`.
- Known gaps (TODO MEM-05b/c/d): refunding a membership Payment (done in MEM-05c,
  see below), automatic lapse/renewal job, manual transfer receipts while
  limited. Admin Finance Charge DTO exposes nullable `subscriptionId` (done).

### S11-MEM-05b — commercial lapse (#66, 2026-12-12)

- `lapseExpiredMemberships(ports, now)` expires every ACTIVE / PAST_DUE subscription
  with `currentPeriodEnd <= now` (→ `EXPIRED`, `Student.accessScope=MEMBERSHIP_ONLY`),
  reusing `lapseSubscriptionToMembershipOnly`. PENDING_PAYMENT, PAUSED and terminal
  rows never lapse. Idempotent (EXPIRED is terminal); each row re-reads the period
  right before lapsing so a renewal payment that landed meanwhile wins, and Prisma
  runs subscription + scope in one transaction per row.
- Exposed as `POST /membership/subscriptions/lapse-expired` (SUPER_ADMIN +
  DIRECTOR session). The `MEMBERSHIP_ONLY` allowlist and checkout/reactivation
  flows are unchanged.
- **Scheduler (2026-12-14).** Instead of a privileged user session, the same route
  also accepts header `x-cron-secret` equal to optional env
  `MEMBERSHIP_LAPSE_CRON_SECRET` (>= 32 chars when set), compared in constant time
  (`middleware/cron-secret.ts`). The cron path is opt-in on this single route only
  (the header opens no other membership route); with the secret unset/empty any
  `x-cron-secret` header is rejected (403) and a wrong value is 401 (no fallback
  to a session). The secret is never logged or returned. Trigger:
  `.github/workflows/membership-lapse.yml` (daily 06:15 UTC + manual), driven by
  GitHub secrets `MEMBERSHIP_LAPSE_API_URL` / `MEMBERSHIP_LAPSE_CRON_SECRET`; it
  skips without failing when they are missing. QA and Prod must each configure
  their own URL + secret (no sharing across environments). Student notification on
  lapse remains a follow-up.

### S11-MEM-05c — membership refund (#65 / #66, 2026-12-12)

- `confirmTotalRefund` branches on `charge.subscriptionId`: membership Payments get a
  Refund and `REFUNDED` status but **no** RevenueAllocation (they never had an
  ORIGINAL; academy-retained, #65), so no REVERSAL is written. Class/enrollment
  refunds are unchanged and still require ORIGINAL.
- Access is reversed inside the same transaction through
  `FinanceStore.revokeMembershipForCharge` (mirror of `activateMembershipForCharge`):
  live subscription → `CANCELLED` (`cancelledAt` set) and
  `Student.accessScope=MEMBERSHIP_ONLY`, the same commercial shell as a lapse; the
  student can check out again. Terminal subscriptions are a no-op so refunding an
  old Payment cannot downgrade a student with a newer ACTIVE subscription.
- The 7-day refund policy shown in the UI is **not** enforced server-side in the MVP:
  staff (SUPER_ADMIN / DIRECTOR / `finance:update`) decide. The endpoint and its
  permissions are unchanged. The refund records the ledger only; it does not call
  the PSP.

### S11-MEM-06 — plan price/copy history (#65, 2026-12-14)

- `MembershipPlanRevision` is an **append-only audit of the live plan**, not a second
  price table: checkout and the catalog keep reading `MembershipPlan`; subscriptions keep
  their own `frozen*` fields, which a catalog edit never rewrites.
- Each row stores the **new** snapshot (name, billing period, amount, currency, monthly
  equivalent, savings, highlights) plus `changedByUserId` (null for the seeded/backfilled
  initial row). Written by the plan store in the same transaction as create/update, only
  when price or copy actually changes; active/recommended/order edits are not logged.
  Per-plan `benefits` do not exist (shared constant), so they are not snapshotted.
- A DB trigger rejects UPDATE/DELETE on the table and FKs are `RESTRICT`; the API only
  exposes `GET /membership/plans/:id/history` (SUPER_ADMIN + DIRECTOR). Integration test
  cleanup lifts the trigger inside a transaction on disposable data only.
- Migration backfills one initial revision per existing plan at its `created_at` with the
  current values; earlier edits made before this ticket are unknowable.

## 67. Blabla2Go landing is an admin-editable singleton

**Context.** The public `/blabla2go` page started as scraped static copy. Product
needs Directors to change price, duration, first-session date/time, schedule
summary and paste replacement bullets without a deploy.

**Decision.** Persist one `Blabla2GoOffer` row (`id = 'singleton'`). Public
`GET /public/blabla2go` (no auth). Staff `GET|PATCH /blabla2go/offer`
(SUPER_ADMIN + DIRECTOR mutate; ADMINISTRATIVE read-only). Money as minor units;
enroll URL must be https. No booking/checkout in this table — external Payment
Link only until native enrollment exists.

**Consequence.** Admin nav «Blabla2Go» under Academia (below Membresía) edits
the same content the landing reads. Static fallback remains if the API is down.

## 72. Marketing Mailchimp-lite + blog share tags (not transactional Notification)

**Context.** Spanish2Go used Mailchimp for lead magnets (píldoras) and needs a
minimal in-house list + campaign sender plus a public blog. Product slice 1C:
contacts/tags/public subscribe, campaign draft/send, first public blog — all
gated to SUPER_ADMIN / DIRECTOR (no ADMINISTRATIVE `marketing.*` yet).

**Decision.** Introduce domain tables `MarketingTag`, `MarketingContact` (+
N:N), `MarketingCampaign`, `BlogPost` (+ N:N to the same tags). Campaign email
delivery reuses Resend credentials (`NOTIFICATIONS_ENABLED` + `RESEND_*`) via
the same HTTP sender helper, but **must not** create `Notification` rows or go
through the transactional publisher. Public `POST /public/marketing/subscribe`
is unauthenticated, consent-required, honeypot + IP rate-limit; idempotent on
email. Pill CTAs point to internal `#suscribirse` with the pill’s tag slug.
Blog drafts are never listed on `/public/blog*` or sitemap; published posts are.
“Preparar post de blog” clones campaign subject/body into a `BlogPost` DRAFT
with the same tag for later editorial polish.

**Consequence.** Marketing ≠ notifications. Contact import/export (CSV UTF-8
BOM + Excel parse in UI → `POST /marketing/contacts/import`, máx. 2000 filas,
upsert + merge tags) landed as MKT-04. Future ADMINISTRATIVE permissions,
double opt-in, automations, and rich email builders stay out of slice 1C.

## 71. Public experience preference (student/teacher + UI locale) — MEJ-03a/c

**Context.** The Spanish2Go public landing serves both learners and teachers.
Product wants a first-visit choice that personalizes navigation copy without
changing auth roles. Full landing i18n (EN/ZH/FR/IT/DE/PT/AR) is the end state
(MEJ-03b) after director-general / subdirector org work; MEJ-03a scaffolds
preference + modal; MEJ-03c personalizes sections/nav by audience.

**Decision.** Store an anonymous visitor preference in `localStorage`
(`spanish2go-public-experience`: `{ audience: student|teacher, locale, version }`).
On `/` only, if missing, show a blocking welcome modal: flag language selector
(ES first/default, then EN/ZH/FR/IT/DE/PT/AR; modal copy only) + two equal CTAs.
Choosing persists audience + locale and never reopens unless storage is cleared.
`HomeHeroPanel` greeting switches in Spanish (`TU ESPACIO DOCENTE` /
`Hola, profe` vs `TU ESPACIO DE APRENDIZAJE` / `Hola, estudiante`). Preferencia ≠
rol: no permissions, no account binding. `PublicContentScope` +
`isAudienceVisible` filter matching scopes. Sections/nav without a student
variant stay visible with **«Próximamente»** (not hard-hidden). Copy differs by
audience (e.g. 1:1 → «Clases individuales» vs «Mentorías individuales»).
Píldoras are dual (`audience: student|teacher`). SEO: client-only filter; no
duplicate URLs. `PublicExperienceProvider` also wraps `PublicOfferShell`.

**Consequence.** Landing body stays `es-AR` until MEJ-03b. MEJ-02 (auth CTAs)
remains separate.

## 73. Student private class purchase (AMP-06) — extends #70

**Context.** AMP-05 (#70) only changes the assigned teacher. Product needs a
separate student self-serve flow to **buy** a 1:1 class (type → slot → pay),
with real Course prices and Payment Domain checkout — not a stub.

**Decision.** Introduce `TeacherPrivateOffer` (teacher + priced
`ONE_TO_ONE_60|90` Course), `TeacherAvailabilityWindow` (weekly UTC windows),
and `PrivateClassBooking` (`PENDING_PAYMENT` → `CONFIRMED` on Charge
SUCCEEDED). Student APIs: list offers, list slots (windows − busy sessions),
create booking (scaffold Group/Enrollment/ClassSession + OPEN Charge +
`startStudentCheckout`). Staff publishes offers and windows on teacher detail.
Avatar: `Teacher.avatarStorageKey` + signed `avatarUrl` on teacher/catalog/
offers. Packs N deferred («Próximamente»). Membresía stays AMP-05 only.

**Consequence.** UI: `/dashboard/student/clases-privadas` wizard. No double
auto-charge: scaffold creates the Charge; payment confirm marks booking
CONFIRMED via `registerAfterPaymentSucceeded`.

## 70. Student private teacher picker (AMP-05)

**Context.** Staff assign 1:1 teachers via `/students/:id/teacher`
(`assignments.create`). Product wants authenticated students to choose a
compatible teacher under «Mi membresía», without a public marketplace.

**Decision.** Add self-scoped endpoints `GET /students/me/teachers`,
`GET|POST /students/me/teacher`. Session STUDENT only; `accessScope` middleware
keeps them behind FULL (MEMBERSHIP_ONLY sees membership UI copy, not the
catalog). Catalog filters: `isActive`, `availability !== UNAVAILABLE`, and
MEJ-01 level compatibility. DTO is sanitized (name, levels, availability,
`avatarUrl` — no email, userId, or finance %). Self-assign reuses
`assignTeacherToStudent` with actor STUDENT (no `assignments.create` grant).
Staff admin routes unchanged. Booking / purchase of classes is AMP-06 (#73),
not this picker.

**Consequence.** UI block under membership panel on `/dashboard/membership`.
Students can replace their assignment; staff can still override via admin
assignment APIs.

## 69. Group auxiliary teachers (AMP-01)

**Context.** Groups had a single optional `Group.teacherId` used both for
operational ownership (classes, attendance, notes, materials, hubs) and for
finance freeze (`RevenueAllocation.teacherId`). Product needs co-teachers on
group courses without inventing a multi-teacher payout model yet.

**Decision.** Keep `Group.teacherId` as **principal**. Add join table
`group_auxiliary_teachers` (unique `(groupId, teacherId)`, max 5). Auxiliaries
get the same **operational** access as the principal (read group/roster;
classes / attendance / notes / materials R/W; Teacher Hub related students).
They cannot assign/unassign teachers or change principal. Promoting an
auxiliary to principal drops the auxiliary row. Assigning the principal as
auxiliary is rejected. **Finance unchanged:** allocations and settlements still
resolve only `Group.teacherId` (#41). Proration of the teacher share across
auxiliaries is deferred.

**Consequence.** API: `GET|POST /groups/:id/auxiliaries`,
`DELETE /groups/:id/auxiliaries/:teacherId`. UI on group detail. Schedule
conflict detection includes groups where the teacher is principal or auxiliary.

## 68. Teacher teaches N CEFR levels (AMP-02 + MEJ-01)

**Context.** Stage 2 stored a single `teachers.level`. Product needs one teacher
to teach several CEFR bands, and assignments must not pair a student with a
teacher who does not teach that student's placement level.

**Decision.** Replace singular `level` with join table `teacher_cefr_levels`
(`TeacherCefrLevel`: unique `(teacherId, level)`). Public DTO field is
`levels: TeacherLevel[]` (min 1). Migration backfills from the old column then
drops it. Domain stores sort/dedupe via `sortTeacherLevels`. Assignment
(`POST /students/:id/teacher`) rejects when
`!teacherLevelsIncludeStudent(teacher.levels, student.level)`. UI: checkboxes on
teacher create/edit; assignment modal filters the teacher list to compatible
active teachers.

**Consequence.** Clients that sent/received `level` must use `levels`. OpenAPI
keeps a plain array schema (no Zod `.transform`). AMP-05 catalog can reuse
`levels` without another schema change.

---

### S11-MEM-05d — membership transfer receipts (#65 / #66, 2026-12-14)

- `/students/me/finance/submissions*` stays blocked for `MEMBERSHIP_ONLY` (guard
  unchanged). Instead, `/students/me/membership/submissions*` (already inside the
  `/students/me/membership` allowlist prefix) exposes the same operations scoped to
  **membership Charges only** (`charge.subscriptionId` + owner). The routes reuse
  `createPaymentSubmission` and the receipt storage services; no new finance logic.
- Non-membership or foreign Charges/submissions answer 404 (no existence leak).
- Creating a submission or attaching a receipt never changes the subscription or
  `accessScope`. The only activation path is unchanged: staff approve →
  `approvePaymentSubmission` → MANUAL Payment → `succeedPayment` →
  `activateMembershipForCharge` (no RevenueAllocation, #65).

## 74. Public student registration via application + staff approval (2026-12-18)

**Context.** MVP go-live needs both staff-provisioned students (invite/activation)
and a public intake path. Instant self-serve User creation would bypass placement
and community gatekeeping.

**Decision.** Public `/registro` creates a `StudentApplication` (`PENDING`) only —
no `User`/`Student` until staff approves. Staff bandeja
`/dashboard/students/applications` sets placement level, optionally assigns a
teacher, then `createStudent` (invite path) + `ACCOUNT_ACTIVATION_INVITED`.
Reject sends a best-effort Resend notice without an in-app Notification (no user
yet). Staff still create students directly via `POST /students`. New notification
type `STUDENT_APPLICATION_RECEIVED` alerts SUPER_ADMIN/DIRECTOR. Marketing
subscribe remains a separate lead path (#72). Packs N clases stay deferred (#73).

**Consequence.** Ops must enable Resend for invites to land. Migration
`20261218180000_student_applications`. Go-live checklist:
`docs/GO_LIVE_MVP_WEEK.md`.

## 75. Class access gate + cancellation billing window (2026-12-18)

**Context.** Finance audit (`docs/audits/FINANCE_AUDIT.md` §7) required explicit
rules for when a student may see `meetingUrl` and when cancelling a class voids
the Charge. Pay-per-class debt must not snowball; package/membership debt is
stricter.

**Decision.**
1. **Package / membership:** any OPEN Charge with `subscriptionId` hides
   `meetingUrl` for STUDENT (list/detail/calendar).
2. **Pay-per-class:** max **1** OPEN class-session Charge (`classSessionId` set,
   `subscriptionId` null). With 0 or 1 debt the student still sees the link;
   with ≥2 debts the link is stripped. Auto-charge and private booking refuse a
   second OPEN class debt.
3. **Cancellation:** academy setting `classCancellationNoticeHours` (default
   **48**, range 1–720). On soft-cancel / `isActive=false`, if
   `startAt − now ≥ noticeHours` → cancel OPEN Charge; otherwise keep it
   (student still owes).
4. Staff finance Charge DTOs include `studentName` for operable admin panels.
5. Staff may manually cancel OPEN Charges via `POST /finance/charges/:id/cancel`
   (`finance.update`) + UI **Anular** (FIN-P1-01).

**Consequence.** Migration `20261218190000_finance_cancellation_notice`. Meeting
URL remains stored; gate is response-only for STUDENT. Paid Charges are never
auto-refunded by cancel.

**Clarifications (planning 2026-12-18, no code change).**
- `#75` does **not** implement `dueAt` / overdue (FIN-P0-02 remains open unless
  Product accepts status quo for READY WITH CONDITIONS).
- OPEN GROUP/`enrollmentId` Charges are **outside** the current meetingUrl gate
  (neither class-session nor `subscriptionId` package). Product must confirm
  acceptance or request a follow-up change — see
  `docs/audits/environment/GO_LIVE_BLOCKERS.md` decisions D1/D2.
- Late PSP webhooks cannot `succeedPayment` a non-OPEN Charge (domain guard).

## 76. Go-live DNS freeze until 2026-12-22 (2026-12-18)

**Context.** PROD canónico `spanish2go.online` still resolves to legacy WordPress
(Bluehost). Academia already runs on `academia-prod.vercel.app` + Neon PROD.

**Decision.** Do **not** change DNS/TLS of `spanish2go.online` before
**Tuesday 22 December 2026**. Until then, complete QA validation, promote
go-live code, migrate Neon, and smoke PROD on the Vercel fallback host. LIVE
webhooks must not target the WordPress host. Cutover steps live in
`docs/audits/environment/GO_LIVE_TUESDAY_RUNBOOK.md`.

**Consequence.** READY WITH CONDITIONS requires post-cutover health on the
canonical host plus Resend inbox smoke and at least one supervised payment
path. As of 2026-12-18 night: go-live is on `main`, Neon PROD migrated, and
`academia-prod.vercel.app` smokes (health/login/registro) pass; DNS remains
frozen. Operator action list:
`docs/audits/environment/OPS_PENDING_OWNER.md`. Marketing remains OOS for the
launch gate.

---

## 77. Academic ABM: deactivate, split lists, then permanent delete

**Context.** Students, teachers, courses and groups only had soft-delete.
Operators needed inactive records kept for reactivation or later contact, and
a confirmed hard delete only after deactivation. Finance and LMS history use
`onDelete: Restrict`.

**Decision.**
- `DELETE /{resource}/:id` remains soft-deactivate (`isActive=false`). Student
  and group deactivate also soft-deactivate active enrollments so capacity and
  activity stop.
- Lists default to **Activos**; **Inactivos** is a separate filter for
  reactivation / later outreach. Campaign sending stays out of this slice.
- `PATCH isActive=true` reactivates. UI shows **Reactivar** only when inactive.
- `DELETE /{resource}/:id/permanent` is allowed only when already inactive
  (409 otherwise). UI confirms with **Borrar definitivamente**.
- Permanent delete removes the academic row (and User for student/teacher)
  when there is no blocking history. Finance, membership, online progress,
  teacher groups/assignments/settlements, or course groups → 409; the record
  stays inactive.
- LMS-04 still forbids hard-delete of online modules/lessons as a standalone
  action. Whole-course permanent delete is decision #78.

**Consequence.** Inactive directories are the operational holding area.
Hard delete is a second, explicit step and cannot erase payment history.

---

## 78. Online courses: draft/published/archived lists, then permanent delete

**Context.** Archived online courses stayed mixed in `/dashboard/online-courses`.
Operators needed the same split as academic ABM, and a confirmed hard delete
only after archive. Modules, lessons, accesses, progress and charges use
`onDelete: Restrict`. LMS-04 still forbids deleting a module or lesson on its
own.

**Decision.**
- Admin list tabs: **Borradores**, **Publicados** (default), **Archivados**
  (`ARCHIVED` or `isActive=false`).
- Archive remains `POST …/archive`. Restore is `POST …/restore` → `DRAFT` +
  `isActive=true` (does not republish).
- `DELETE /online-courses/:id/permanent` only when archived or inactive.
  409 if student access, progress, quiz attempts, submissions or charges
  remain. Otherwise the unused content tree and course row are removed;
  document storage keys are deleted best-effort.
- Individual module/lesson hard-delete stays forbidden (LMS-04).

**Consequence.** Archived courses are the holding area. Hard delete cannot
erase student or payment history.

