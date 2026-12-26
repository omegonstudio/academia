# Route Map — Academia

> Source of truth for application navigation and planned routes.
> Update this file in every PR that adds, changes, removes or materially changes a route.

Legend:
- `[x]` Implemented and validated
- `[~]` Partially implemented
- `[ ]` Planned
- `[!]` Blocked / decision required

## Stage 0 — Foundation + Infrastructure — COMPLETE

### Public web routes (indexable)

| Status | Route       | Notes                                                              |
| ------ | ----------- | ------------------------------------------------------------------ |
| `[x]`  | `/`         | Home pública Spanish2Go: propuesta de valor + secciones oferta + cursos destacados (`GET /public/online-courses`) + CTA asesoría. Modal client-only de primera visita (MEJ-03a/c: audiencia estudiante/profesor + locale UI; secciones/nav con «Próximamente» o copy por audiencia; sin URL duplicada ni SEO por preferencia). |
| `[x]`  | `/profesores-no-nativos` | Página pública formación/comunidad para profes no nativos (copy documentado). En sitemap. |
| `[x]`  | `/cursos` | Catálogo público de cursos online (`GET /public/online-courses`). Solo PUBLISHED + isActive. En sitemap. |
| `[x]`  | `/cursos/[slug]` | Landing pública de curso online (`GET /public/online-courses/:slug`). No está en `privateRoutePrefixes`. Slugs PUBLISHED+isActive enumerados en `sitemap.xml`. |
| `[x]`  | `/pildoras-educativas` | Hub de recursos gratuitos (píldoras): grid filtrado por audiencia (estudiante ≠ profesor); empty + CTA suscripción. En sitemap. |
| `[x]`  | `/pildoras-educativas/sindrome-del-impostor` | Ficha teacher; CTA → `#suscribirse` + tag. |
| `[x]`  | `/pildoras-educativas/ensena-a-debatir` | Ficha teacher; CTA → `#suscribirse`. |
| `[x]`  | `/pildoras-educativas/hablar-por-los-codos` | Ficha teacher; CTA → `#suscribirse`. |
| `[x]`  | `/pildoras-educativas/primeros-pasos-en-espanol` | Ficha student; CTA → `#suscribirse` + tag newsletter. |
| `[x]`  | `/pildoras-educativas/escuchar-sin-miedo` | Ficha student; CTA → `#suscribirse` + tag newsletter. |
| `[x]`  | `/blog` | Índice blog público (solo PUBLISHED) con cards (portada condicional, tag+fecha, título, excerpt, autor). En sitemap. |
| `[x]`  | `/blog/[slug]` | Post publicado; cover/autor opcionales; slugs en sitemap vía `GET /public/blog/slugs`. Borradores 404. |
| `[x]`  | `/blog/tag/[slug]` | Filtro por tag compartido (`MarketingTag`). |
| `[x]`  | `/mentorias` | Mentorías / 1:1 documentadas + CTA a `/asesoria`. Sin disponibilidad ficticia. En sitemap. |
| `[x]`  | `/blabla2go` | Club Blabla2Go — contenido desde `GET /public/blabla2go` (admin editable #67); CTA Stripe externo + asesoría. En sitemap. |
| `[x]`  | `/dashboard/blabla2go` | Admin oferta Blabla2Go (precio, fecha, horario, copys). SUPER_ADMIN/DIRECTOR editan; ADMINISTRATIVE lectura. |
| `[x]`  | `/dashboard/marketing/contacts` | Contactos + tags + import/export CSV/Excel. SUPER_ADMIN/DIRECTOR (#72). |
| `[x]`  | `/dashboard/marketing/campaigns` | Campañas draft/send + “Preparar post”. SUPER_ADMIN/DIRECTOR. |
| `[x]`  | `/dashboard/marketing/blog` | CRUD blog admin (crear/editar + portada + publicar). SUPER_ADMIN/DIRECTOR. |
| `[x]`  | `GET /public/blabla2go` | Público, sin auth. |
| `[x]`  | `GET|PATCH /blabla2go/offer` | Staff; PATCH solo SUPER_ADMIN + DIRECTOR. |
| `[x]`  | `POST /public/marketing/subscribe` | Lead público (consent + tagSlug); honeypot + rate-limit. |
| `[x]`  | `GET /public/blog` / `GET /public/blog/tag/:slug` | Solo publicados; **summary** (sin `bodyMarkdown`); `coverUrl` + `authorName`. |
| `[x]`  | `GET /public/blog/:slug` / `GET /public/blog/slugs` | Detalle con body; slugs para sitemap. |
| `[x]`  | `GET/POST /marketing/contacts` · `GET/PATCH /marketing/contacts/:id` | SA/Director. |
| `[x]`  | `GET /marketing/contacts/export` · `GET /marketing/contacts/import-template` · `POST /marketing/contacts/import` | SA/Director; CSV UTF-8 BOM; import JSON rows (máx. 2000) desde CSV/Excel en UI. |
| `[x]`  | `GET/POST /marketing/tags` | SA/Director. |
| `[x]`  | `GET/POST /marketing/campaigns` · `PATCH /marketing/campaigns/:id` · `POST .../send` · `POST .../prepare-blog-post` | SA/Director; send vía Resend ≠ Notification. |
| `[x]`  | `GET/POST /marketing/blog-posts` · `PATCH /marketing/blog-posts/:id` | SA/Director; `authorName`; `coverUrl` firmada. |
| `[x]`  | `POST /marketing/blog-posts/:id/cover/upload` · `POST .../cover/complete` · `DELETE .../cover` | SA/Director; imagen JPEG/PNG/WebP. |
| `[x]`  | `/asesoria` | CTA asesoría gratuita 30 min vía mailto/tel público; sin booking automático. En sitemap. |
| `[x]`  | `/registro` | Solicitud pública de inscripción (#74). No crea User; staff aprueba en `/dashboard/students/applications`. En sitemap. |
| `[x]`  | `POST /public/student-applications` | Público; rate-limit; crea `StudentApplication` PENDING. |
| `[x]`  | `GET /student-applications` · `GET .../:id` | `students.read`. |
| `[x]`  | `POST /student-applications/:id/approve` · `.../reject` | `students.create`; approve → createStudent + invite (+ teacher opcional). |
| `[x]`  | `GET /notifications/email-status` | Auth; `{ enabled, configured }` sin secretos (go-live Resend). |
| `[x]`  | —           | **Decisión:** no se restauran rutas legacy EN `/about|/courses|/teachers|/contact`. Catálogo LMS vive en `/cursos` (no en `/courses`). |

Auth & shell: HttpOnly session (`GET /auth/me`). Módulos operativos del dashboard
cableados a API real (Fase 3). Sin DEV bypass. `lib/academy-data.ts` eliminado (Fase 4).

### Private web routes (never indexed)

| Status | Route        | Access                                                                 |
| ------ | ------------ | ---------------------------------------------------------------------- |
| `[x]`  | `/login`     | Real `POST /api/auth/login` (credentials include). No DEV bypass. `noindex`. Redirects to `/dashboard` if session exists. |
| `[x]`  | `/dashboard` | Gated by server `getSession()` → `/login`. Shell identity from `/auth/me`. Hub operativo vía módulos Fase 3. |
| `[x]`  | `/dashboard/membership` | Planes Nivel Plata + panel alumno + selector de profesor AMP-05/#70 (cambiar profe; FULL; avatar). Admin planes SUPER_ADMIN/DIRECTOR; ADMINISTRATIVE solo lectura. |
| `[x]`  | `/dashboard/student/clases-privadas` | Wizard compra 1:1 AMP-06/#73 (oferta → slot → checkout real). FULL; MEMBERSHIP_ONLY ve copy de reactivación. Distinto de Membresía. |
| `[x]`  | `/dashboard/students` | API real `GET/POST /students`. Filtro Activos / Inactivos. Link a solicitudes. Session gate via layout. |
| `[x]`  | `/dashboard/students/applications` | Bandeja `/registro`: listar/aprobar/rechazar (`students.read` / `students.create`). |
| `[x]`  | `/dashboard/students/[id]` | API real `GET/PATCH/DELETE`; si inactivo: Reactivar + Borrar definitivo (`DELETE …/permanent`). Teacher via `/students/:id/teacher`; reenviar invitación. |
| `[x]`  | `/dashboard/teachers` | API real `GET/POST /teachers` (+ `levels[]` CEFR AMP-02/#68, availability, academy % override #55). Filtro Activos / Inactivos. |
| `[x]`  | `/dashboard/teachers/[id]` | API real `GET/PATCH/DELETE`; si inactivo: Reactivar + Borrar definitivo. Multi-level AMP-02/#68; split #55; avatar upload; ofertas privadas + ventanas AMP-06. |
| `[x]`  | `/dashboard/assignments` | API real assign via `POST /students/:id/teacher` (MEJ-01: solo profesores cuyo `levels` incluye el nivel del estudiante). |
| `[x]`  | `/dashboard/courses` | API real `GET/POST /courses` (`courseType`/`serviceType`). Filtro Activos / Inactivos. Session gate via layout. |
| `[x]`  | `/dashboard/courses/[id]` | API real `GET/PATCH/DELETE` (soft-delete); si inactivo: Reactivar + Borrar definitivo. Materiales (LINK + FILE 3-step). Session gate via layout. |
| `[x]`  | `/dashboard/online-courses` | Backoffice cursos online: listado + crear (`GET/POST /online-courses`). Pestañas Borradores / Publicados / Archivados. |
| `[x]`  | `/dashboard/online-courses/[id]` | Editor: datos, publish/unpublish/archive (LMS-03: requisitos de publicación), módulos/lecciones/assets (LMS-02: form lección). Si archivado: Restaurar + Borrar definitivo (`DELETE …/permanent`). |
| `[x]`  | `/dashboard/student/courses` | Estudiante: cursos online inscritos + progreso %. |
| `[x]`  | `/dashboard/student/courses/[slug]` | Viewer: temario, lección, progreso, quiz, prev/next. |
| `[x]`  | `/dashboard/groups` | API real `GET/POST /groups` (+ teacher/schedule opcionales al crear). Filtro Activos / Inactivos. Session gate via layout. |
| `[x]`  | `/dashboard/groups/[id]` | API real detail: PATCH/DELETE; si inactivo: Reactivar + Borrar definitivo; principal + auxiliares AMP-01/#69; scheduleOptionId; enrollment máx. 15. Session gate via layout. |
| `[x]`  | `/dashboard/calendar` | API real `GET /classes/calendar?from&to` (mes civil). Session gate via layout. |
| `[x]`  | `/dashboard/classes` | API real `GET/POST /classes` + generate `POST /groups/:id/classes/generate`. Session gate via layout. |
| `[x]`  | `/dashboard/classes/[id]` | API real detail: PATCH/DELETE; attendance + notes + materials panels. Session gate via layout. |
| `[x]`  | `/dashboard/administratives` | List + create (`GET /administratives`, `POST /users/administratives`) + salario HR opcional. Nav: SUPER_ADMIN/DIRECTOR only. |
| `[x]`  | `/dashboard/administratives/[id]` | Ficha HR: edición, Desactivar/Reactivar; si inactivo, Borrar perfil (confirm). AMP-04. |
| `[x]`  | `/dashboard/permissions` | API real catalog + grant/revoke ADMINISTRATIVE. Nav: SUPER_ADMIN/DIRECTOR only. |
| `[x]`  | `/dashboard/settings` | Session from `/auth/me`; change password `POST /auth/password/change`; logout. Theme still local. All roles (nav for STUDENT/TEACHER too). |
| `[x]`  | `/design-system` | Internal UI kit page from academia-front (`noindex` via robots disallow). |

### API routes

| Status | Route              | Notes                                                                    |
| ------ | ------------------ | ------------------------------------------------------------------------ |
| `[x]`  | `GET /health`      | 200/`ok` or 503/`degraded`. Separates `configuration` from `database`. No secrets. |
| `[x]`  | `POST /auth/login` | Zod-validated. Sets HttpOnly cookie. Throttled per IP. Identical 401 for every failure. |
| `[x]`  | `POST /auth/logout`| 204, clears the cookie.                                                  |
| `[x]`  | `GET /auth/me`     | Requires a valid session; reloads the user, so revocation is immediate.  |
| `[x]`  | `POST /users/directors` | SUPER_ADMIN + `requirePermission(users, create)`. Provisions DIRECTOR. |
| `[x]`  | `POST /users/administratives` | `users.create`; crea User + AdministrativeProfile; salary solo SUPER_ADMIN/DIRECTOR (#55). |
| `[x]`  | `GET /administratives` | `users.read`. Lista fichas HR. |
| `[x]`  | `GET /administratives/:id` | `users.read`. |
| `[x]`  | `PATCH /administratives/:id` | `users.update`; salary* solo SUPER_ADMIN/DIRECTOR (#55). |
| `[x]`  | `DELETE /administratives/:id` | Soft-deactivate (`isActive=false` profile+User). `users.update` (no `users.delete` en catálogo). AMP-04. |
| `[x]`  | `DELETE /administratives/:id/permanent` | Hard delete solo si ya inactivo (204). 409 si activo o FKs. AMP-04. |
| `[x]`  | `POST /users/teachers` | `requirePermission(users, create)`. SUPER_ADMIN/DIRECTOR bypass. |
| `[x]`  | `POST /users/students` | `requirePermission(users, create)`. SUPER_ADMIN/DIRECTOR bypass; TEACHER denied without grant. |
| `[x]`  | `GET /permissions/catalog` | `authenticate` + `requirePermission(permissions, read)`. SUPER_ADMIN/DIRECTOR bypass; others need grant. |
| `[x]`  | `GET /roles/administrative/permissions` | `requirePermission(permissions, read)`. Lists ADMINISTRATIVE grants. |
| `[x]`  | `POST /roles/administrative/permissions` | `requirePermission(permissions, update)`. Grants to ADMINISTRATIVE (idempotent 201/200). |
| `[x]`  | `DELETE /roles/administrative/permissions` | `requirePermission(permissions, update)`. Revokes from ADMINISTRATIVE (idempotent 204). |
| `[x]`  | `GET /students` | `requirePermission(students, read)`. Lista perfiles académicos (activos e inactivos; la UI los separa). |
| `[x]`  | `POST /students` | `requirePermission(students, create)`. Crea User+Student o perfil sobre STUDENT existente. |
| `[x]`  | `GET /students/:id` | `students.read` o el propio STUDENT (ownership). Sin secretos de User. |
| `[x]`  | `PATCH /students/:id` | `requirePermission(students, update)`. `isActive=true` reactiva. |
| `[x]`  | `DELETE /students/:id` | `requirePermission(students, delete)`. Baja lógica (`isActive=false`) + desactiva inscripciones. |
| `[x]`  | `DELETE /students/:id/permanent` | `students.delete`. Hard delete solo si ya inactivo (204). 409 si activo o historial académico/financiero. #77. |
| `[x]`  | `GET /teachers` | `requirePermission(teachers, read)`. Lista perfiles académicos (`levels[]` AMP-02/#68; activos e inactivos; la UI los separa). |
| `[x]`  | `POST /teachers` | `teachers.create`. Crea User+Teacher; body `levels` (≥1 CEFR); `academyPercentageOverride` solo SUPER_ADMIN/DIRECTOR (#55). |
| `[x]`  | `GET /teachers/:id` | `teachers.read` o el propio TEACHER (ownership). Incluye `levels`, override + % efectivo, `avatarUrl`. |
| `[x]`  | `PATCH /teachers/:id` | `teachers.update`; `levels` opcional; override solo SUPER_ADMIN/DIRECTOR (#55). `isActive=true` reactiva. |
| `[x]`  | `DELETE /teachers/:id` | `requirePermission(teachers, delete)`. Baja lógica (`isActive=false`). |
| `[x]`  | `DELETE /teachers/:id/permanent` | `teachers.delete`. Hard delete solo si ya inactivo. 409 si activo o grupos/asignaciones/liquidaciones. #77. |
| `[x]`  | `POST /teachers/:id/avatar/upload` · `POST .../avatar/complete` · `DELETE .../avatar` | `teachers.update`; MIME imagen + magic bytes; storage S3. |
| `[x]`  | `GET/POST /teachers/:id/availability-windows` · `DELETE .../availability-windows/:windowId` | Staff; ventanas semanales AMP-06. |
| `[x]`  | `GET/POST /private-class-offers` · `PATCH /private-class-offers/:id` | Staff (`teachers.read`/`update`); precio desde Course. |
| `[x]`  | `GET /students/me/private-class-offers` · `GET .../:offerId/slots` · `POST /students/me/private-class-bookings` · `GET .../bookings/:id` | STUDENT + FULL; booking + checkout Payment Domain (#73). POST booking → 409 si paquete OPEN o ya hay 1 clase adeudada (#75). |
| `[x]`  | `GET /students/:id/teacher` | `assignments.read` o el propio STUDENT. Asignación actual. |
| `[x]`  | `POST /students/:id/teacher` | `requirePermission(assignments, create)`. Asigna/reemplaza profesor. TEACHER no puede autoasignarse (actor = sesión). MEJ-01: rechazo si niveles incompatibles. |
| `[x]`  | `DELETE /students/:id/teacher` | `requirePermission(assignments, update)`. Quita la asignación actual. |
| `[x]`  | `GET /courses` | `requirePermission(courses, read)`. Incluye inactivos; la UI los separa. |
| `[x]`  | `POST /courses` | `requirePermission(courses, create)`. Requiere `courseType` + `serviceType`. |
| `[x]`  | `GET /courses/:id` | `requirePermission(courses, read)`. Incluye `courseType` y `durationMinutes` derivado. |
| `[x]`  | `PATCH /courses/:id` | `requirePermission(courses, update)`. Puede cambiar `courseType` / `serviceType`. `isActive=true` reactiva. |
| `[x]`  | `DELETE /courses/:id` | `requirePermission(courses, delete)`. Baja lógica (`isActive=false`). |
| `[x]`  | `DELETE /courses/:id/permanent` | `courses.delete`. Hard delete solo si ya inactivo. 409 si activo o grupos/finanzas. #77. |
| `[x]`  | `GET /groups` | `requirePermission(groups, read)`. Incluye inactivos; la UI los separa. |
| `[x]`  | `POST /groups` | `requirePermission(groups, create)`. Requiere Course existente y activo. |
| `[x]`  | `GET /groups/:id` | `requirePermission(groups, read)`. |
| `[x]`  | `PATCH /groups/:id` | `requirePermission(groups, update)`. Incluye `scheduleOptionId` opcional (opción activa). `isActive=true` reactiva. |
| `[x]`  | `DELETE /groups/:id` | `requirePermission(groups, delete)`. Baja lógica (`isActive=false`) + desactiva inscripciones. |
| `[x]`  | `DELETE /groups/:id/permanent` | `groups.delete`. Hard delete solo si ya inactivo. 409 si activo o historial financiero. #77. |
| `[x]`  | `GET /groups/:id/teacher` | `requirePermission(groups, read)`. Profesor principal del grupo. |
| `[x]`  | `POST /groups/:id/teacher` | `requirePermission(groups, update)`. Asigna/reemplaza principal (activo). Self-assign TEACHER permitido con permiso. Promover auxiliar lo saca de auxiliares. |
| `[x]`  | `DELETE /groups/:id/teacher` | `requirePermission(groups, update)`. Quita principal del grupo (auxiliares intactos). |
| `[x]`  | `GET /groups/:id/auxiliaries` | `groups.read`. Lista auxiliares AMP-01/#69. |
| `[x]`  | `POST /groups/:id/auxiliaries` | `groups.update`. Agrega auxiliar (≠ principal; máx. 5). |
| `[x]`  | `DELETE /groups/:id/auxiliaries/:teacherId` | `groups.update`. Quita auxiliar. |
| `[x]`  | `GET /schedule-options` | `requirePermission(schedules, read)`. Catálogo de franjas semanales (dropdown-ready). |
| `[x]`  | `POST /schedule-options` | `requirePermission(schedules, create)`. day + start/end HH:mm; label derivado. |
| `[x]`  | `GET /schedule-options/:id` | `requirePermission(schedules, read)`. |
| `[x]`  | `PATCH /schedule-options/:id` | `requirePermission(schedules, update)`. |
| `[x]`  | `DELETE /schedule-options/:id` | `requirePermission(schedules, delete)`. Baja lógica. |
| `[x]`  | `GET /groups/:id/students` | `requirePermission(groups, read)`. Enrollments activos (ids; sin perfil privado extra). |
| `[x]`  | `POST /groups/:id/students` | `requirePermission(groups, update)`. Enroll Student activo; máx. 15; sin auto-assignment Teacher. |
| `[x]`  | `DELETE /groups/:id/students/:studentId` | `requirePermission(groups, update)`. Baja lógica del enrollment. |
| `[x]`  | `GET /classes` | Auth. `classes.read` → todas; TEACHER → Groups propios; STUDENT → Groups con Enrollment activo. `?groupId=` opcional. STUDENT: `meetingUrl` null si paquete OPEN o ≥2 clases OPEN (#75). |
| `[x]`  | `POST /classes` | Auth. `classes.create` (admin) o TEACHER del Group. `groupId` + `startAt` + `meetingUrl?` + `meetingDescription?` + `createGoogleMeet?` + `createZoom?` (XOR entre sí y con `meetingUrl`); duración de Course.serviceType. Overlap → 409. Fallo Meet/Zoom post-insert → 201 + `meetCreationFailed` / `zoomCreationFailed`. Zoom ok + Calendar link fail → 201 + `calendarSyncFailed` (Zoom conservado). |
| `[x]`  | `GET /classes/:id` | Auth. Misma regla ownership que list; IDOR → 403. Incluye meetingUrl, googleCalendarEventId, zoomMeetingId, meetingDescription. STUDENT: gate meetingUrl (#75). |
| `[x]`  | `PATCH /classes/:id` | Auth. `classes.update` (admin) o TEACHER del Group. `startAt` / `isActive` / `meetingUrl` / `meetingDescription` / `createGoogleMeet` / `removeGoogleMeet` / `createZoom` / `removeZoom`. Overlap → 409 al reschedule. Sync Meet/Zoom best-effort. `isActive=false` → billing cancel/keep Charge según `classCancellationNoticeHours` (#75). |
| `[x]`  | `DELETE /classes/:id` | Auth. `classes.delete` (admin) o TEACHER del Group. Baja lógica (`isActive=false`); limpia Meet/Zoom gestionados best-effort; aplica billing de cancelación (#75). |
| `[x]`  | `GET /zoom/status` | Auth (cualquier sesión). `{ configured }` vía `ZoomMeetingService.isConfigured()`; sin secretos ni account id. |
| `[x]`  | `POST /groups/:id/classes/generate` | `requirePermission(classes, create)` solamente (sin bypass por ownership de Teacher). `{ from, to }`; ScheduleOption + academy timezone; `generatedCount` / `skippedCount` / `conflictCount`; `meetingUrl=null`; `UNIQUE(groupId, startAt)`. |
| `[x]`  | `GET /classes/calendar` | Auth. Mismo ownership que list; `?from&to` civil (academy timezone); active by `startAt`; nested group/course/teacher + meetingUrl; máx. 93 días. STUDENT: gate meetingUrl (#75). |
| `[x]`  | `GET /classes/:id/attendance` | Auth. Misma ownership de ClassSession; admin/Teacher → todos; STUDENT → solo su fila. Student: `{id,firstName,lastName}`. |
| `[x]`  | `POST /classes/:id/attendance` | `classes.update` o TEACHER del Group. `{studentId,status}`; enrollment activo; `UNIQUE(classSessionId,studentId)` → 409. |
| `[x]`  | `PATCH /classes/:id/attendance/:studentId` | Misma escritura que POST. Solo `status` PRESENT↔ABSENT. Sin DELETE. |
| `[x]`  | `GET /classes/:id/notes` | Auth. Misma ownership de ClassSession; lista `createdAt ASC, id ASC`. |
| `[x]`  | `POST /classes/:id/notes` | `classes.update` o TEACHER del Group. `{content}` trim 1–4000. |
| `[x]`  | `PATCH /classes/:id/notes/:noteId` | Misma escritura. Solo `content`; note debe pertenecer a `:id`. |
| `[x]`  | `DELETE /classes/:id/notes/:noteId` | Misma escritura. Hard delete 204. |
| `[x]`  | `GET /openapi.json` | OpenAPI 3 document (schemas from Zod). Gated by `API_DOCS_ENABLED` (off by default in production). |
| `[x]`  | `GET /docs` | Swagger UI; consumes the in-process OpenAPI doc; cookie session via same-origin `/api`. |

The browser reaches these as `/api/*`, proxied at request time by the Next.js
route `app/api/[...path]` using `API_INTERNAL_URL`. In production Compose the
API publishes no host port. On hosted DEV, Vercel Services run `web` + `api`;
`API_INTERNAL_URL` is injected by a service binding to the internal Express
service (Neon for PostgreSQL DEV).

| Status | Route | Notes |
| --- | --- | --- |
| `[x]` | `GET /notifications` | Session-scoped in-app list + unreadCount |
| `[x]` | `PATCH /notifications/:id/read` | Mark one read |
| `[x]` | `POST /notifications/read-all` | Mark all read |
| `[x]` | UI campana dashboard | Email via Resend when enabled |

### Infrastructure surfaces

| Status | Item                                     | Notes                                                       |
| ------ | ---------------------------------------- | ----------------------------------------------------------- |
| `[x]`  | `docker-compose.yml` + `dev`/`prod` overrides | Isolated by `COMPOSE_PROJECT_NAME`; separate volumes.   |
| `[x]`  | `.github/workflows/ci.yml`               | Lint, typecheck, unit, integration (real PostgreSQL), build, images, secrets hygiene. |
| `[x]`  | `.github/workflows/production.yml`       | `main` only; gated by CI; migrations then health verification. |
| `[x]`  | `robots.txt`                             | Disallows `/dashboard/`, `/login/`, `/api/`.                |
| `[x]`  | `sitemap.xml`                            | Public routes only.                                         |
| `[x]`  | Migration `20260912215052_init_identity` | `users` table + `user_role` enum, snake_case. No destructive statements. |
| `[x]`  | OpenAPI + Swagger (`/openapi.json`, `/docs`) | Cookie-session Try it out; `API_DOCS_ENABLED`; smoke: `docs/API-SMOKE.md`. |

### Carried forward
- Public teacher directory → later stage, once teacher data exists and privacy is decided.
- Contact form with persistence → later stage; a form that discarded messages would be a fake feature.

## Stage 1 — Identity, Roles & Permissions

- [x] `POST /users/directors` — SUPER_ADMIN + `requirePermission(users, create)`
- [x] `POST /users/administratives` — `requirePermission(users, create)`
- [x] `POST /users/teachers` — `requirePermission(users, create)`
- [x] `POST /users/students` — `requirePermission(users, create)`
- [x] Permission model (DB + domain + HTTP) — `permissions` / `role_permissions`; catalog; `hasPermission`; admin grant/revoke API
- [x] `GET /permissions/catalog` — `requirePermission(permissions, read)`
- [x] `GET|POST|DELETE /roles/administrative/permissions` — read / update via `requirePermission`
- [x] `requirePermission(module, action)` — mounted on permission-management and user-provisioning; academy routes use `requirePermission` and/or ownership
- [x] `/dashboard` — role-aware hub + links to existing modules
- [x] Permission-change audit trail — DB append on GRANT/REVOKE (no list UI yet)
- [x] Authorization matrix for **Stage 1** API routes (`authorization-matrix.test.ts`) — not a full multi-module matrix
- [x] `/dashboard/settings` — session/identity; no editable academy config in Stage 1
- [x] `/dashboard/administratives` — list + create ADMINISTRATIVE (+ salary HR)
- [x] `/dashboard/administratives/[id]` — edit ficha / salary HR + Desactivar/Reactivar (AMP-04)
- [x] `/dashboard/permissions` — catalog + grant/revoke ADMINISTRATIVE

TODO:
- Expand authorization matrix across all academy modules (Stage 9).
- Optional: GET list of ADMINISTRATIVE users if a directory is required later.

## Stage 2 — Students & Teachers — DONE (API + UI)

- [x] `/dashboard/students`
- [x] `/dashboard/students/[id]`
- [x] `/dashboard/teachers`
- [x] `/dashboard/teachers/[id]`

Done:
- Student CRUD (API + UI; soft delete; ownership read for STUDENT).
- Teacher CRUD (API + UI; soft delete; availability; ownership read for TEACHER).
- Levels (CEFR), active/inactive, basic profiles, own-read ownership tests.

## Stage 3 — Assignments & Academic Structure — API + UI DONE (history deferred)

- [x] `/dashboard/assignments`
- [x] `/dashboard/courses`
- [x] `/dashboard/courses/[id]`
- [x] `/dashboard/groups`
- [x] `/dashboard/groups/[id]`

Done:
- Student → teacher assignment UI + API (current link only; no history).
- Prevent teacher self-assignment (actor TEACHER blocked server-side).
- Course + Group CRUD UI + API (soft delete; courseType + serviceType; duration derived).
- Group → Teacher UI + API.
- ScheduleOption selection on Group (`scheduleOptionId`; catalog labels).
- Enrollment UI + API (soft deactivate; max 15; capacity display).
- `Course.serviceType` + derived `durationMinutes`; `Course.courseType` REGULAR | TEACHER_TRAINING.

TODO:
- Assignment history.

## Stage 4 — Classes & Calendar — CORE DONE (partial)

- [x] `/dashboard/classes`
- [x] `/dashboard/classes/[id]`
- [x] `/dashboard/calendar`

Done:
- ClassSession CRUD API (`/classes`; duration from serviceType; optional https `meetingUrl`; Google Meet create/update/delete + `meetingDescription` when configured; ScheduleOption required on Group).
- Weekly generation `POST /groups/:id/classes/generate` (idempotent; conflictCount; `classes.create` only; UI `ClassGenerationDialog` on `/dashboard/classes`).
- Calendar API `GET /classes/calendar` + Calendar UI `/dashboard/calendar`.
- Class Sessions UI: list + detail create/edit/soft-delete; Attendance + Notes panels on detail (API ownership).
- Read + write ownership (Teacher of Group / active Enrollment; generate stays permission-gated).
- Attendance + Class notes APIs + UI on `/dashboard/classes/[id]`.
- Conflict detection; academy business timezone; `UNIQUE(groupId, startAt)`.

TODO / deferred (post-MVP):
- Broader RRULE / advanced recurrence.
- Advanced timezones (per user/group).
- GiST/EXCLUDE (see #33).
- Automated Zoom provisioning (Future backlog; Google Meet CRUD shipped).

## Stage 5 — Materials

**Stage 5B API + Storage: DONE.** **Stage 5C UI (contextual): DONE.**

API (cookie session; ownership / entitlement as documented in OpenAPI):

| Method | Path | Notes |
| ------ | ---- | ----- |
| POST | `/materials` | Create LINK (HTTPS only) |
| POST | `/materials/uploads` | FILE intent → PENDING + presigned PUT |
| POST | `/materials/:id/complete` | Verify object → READY |
| GET | `/materials?courseId=` / `?classSessionId=` | Scoped list (XOR required) |
| GET | `/materials/:id` | Metadata (no `storageKey`) |
| GET | `/materials/:id/download` | Signed GET (FILE) or `externalUrl` (LINK) |
| PATCH | `/materials/:id` | title / description |
| DELETE | `/materials/:id` | Soft delete (`isActive=false`; authz = `materials.update`) |

UI (contextual — no materials hub):

- [x] `/dashboard/courses/[id]` — sección **Materiales del curso**
- [x] `/dashboard/classes/[id]` — sección **Materiales de la clase**

Out of scope for Stage 5:

- `/dashboard/materials` / `/dashboard/materials/[id]` (hub)
- `/dashboard/student/materials`, `/dashboard/teacher/materials` (hubs)

Storage: private S3-compatible bucket (MinIO dev / Spaces prod); short-lived signed URLs; no public permanent file URLs.

## Online courses (async)

**API routes: DONE** (domain + HTTP + OpenAPI). **Web UI: DONE** (admin + public + student viewer). **Sitemap:** `/cursos` + published `/cursos/[slug]`. **Paid checkout:** post-MVP.

### Public

| Status | Method | Path | Notes |
| ------ | ------ | ---- | ----- |
| `[x]` | GET | `/public/online-courses` | PUBLISHED + isActive only; card shape (no modules detail URLs) |
| `[x]` | GET | `/public/online-courses/:slug` | Outline titles + asset kinds only; no private URLs |

### Admin (`online_courses.*` permissions; SUPER_ADMIN/DIRECTOR bypass)

| Status | Method | Path | Notes |
| ------ | ------ | ---- | ----- |
| `[x]` | GET/POST | `/online-courses` | List / create |
| `[x]` | GET/PATCH/DELETE | `/online-courses/:id` | Read / update / soft-delete |
| `[x]` | DELETE | `/online-courses/:id/permanent` | `online_courses.delete`. Hard delete solo si archivado o inactivo (204). 409 si sigue vivo o hay alumnos/progreso/cobros. #78. |
| `[x]` | POST | `/online-courses/:id/publish` \| `/unpublish` \| `/archive` \| `/restore` | Status transitions (publish: readiness gate LMS-03; same gate on PATCH `status=PUBLISHED`; restore → DRAFT + isActive). |
| `[x]` | GET/POST | `/online-courses/:id/modules` | Modules CRUD list/create |
| `[x]` | PATCH | `/online-courses/:courseId/modules/:moduleId` | Update module (LMS-04: soft-delete/restore via `isActive`; inactive patchable) |
| `[x]` | POST | `/online-courses/:id/modules/reorder` | Reorder modules |
| `[x]` | GET/POST | `/online-courses/:courseId/modules/:moduleId/lessons` | Lessons |
| `[x]` | PATCH | `…/lessons/:lessonId` | Update lesson |
| `[x]` | POST | `…/lessons/reorder` | Reorder lessons |
| `[x]` | GET/POST | `/online-courses/lessons/:lessonId/assets` | TEXT/LINK/VIDEO assets |
| `[x]` | POST | `/online-courses/lessons/:lessonId/assets/uploads` | DOCUMENT upload intent |
| `[x]` | POST | `/online-courses/assets/:assetId/complete` | Verify object → READY |
| `[x]` | PATCH/DELETE | `/online-courses/assets/:assetId` | Update / soft-delete |
| `[x]` | GET | `/online-courses/assets/:assetId/download` | Signed GET / externalUrl |
| `[x]` | PUT/GET | `/online-courses/lessons/:lessonId/quiz` | Admin quiz (LMS-05: multi-question upsert; preserve IDs if attempts; `attemptCount`) |
| `[x]` | POST/DELETE | `/online-courses/:id/access` | Grant / revoke student access |
| `[x]` | GET | `/online-courses/:id/preview` | Student-like outline without access grant |

### Student (role STUDENT + active access)

| Status | Method | Path | Notes |
| ------ | ------ | ---- | ----- |
| `[x]` | GET | `/students/me/online-courses` | Entitled published courses |
| `[x]` | GET | `/students/me/online-courses/:slug` | Outline + progress + LINEAR locks |
| `[x]` | GET | `/students/me/online-courses/:slug/lessons/:lessonId` | Content; 403 if locked/no access |
| `[x]` | POST | `…/lessons/:lessonId/progress` | `IN_PROGRESS` \| `COMPLETED` |
| `[x]` | POST | `…/enroll-free` | Free courses only |
| `[x]` | GET/POST | `…/lessons/:lessonId/quiz` (+ `/submit`) | Public quiz (no answers) / submit |
| `[x]` | GET/POST | `…/lessons/:lessonId/submissions` | Own text submissions |
| `[x]` | GET | `/students/me/online-courses/assets/:assetId/download` | Entitled download |

## Stage 6 — Finance & Settlements

**Stage 6A design: DONE** (`docs/DECISIONS.md` #41 + #44).  
**Stage 6B-1 domain: DONE.**  
**Stage 6B-2 Finance API: DONE** (HTTP + OpenAPI + webhooks stub + MANUAL).  
**Stage 6C Finance UI: DONE** (integrated with API; no mocks).  
**Stage 6D Auto-charge: DONE** (ONE_TO_ONE on ClassSession create/generate;
GROUP_120 on enroll for current academy-timezone month; unique DB constraints;
Payment MANUAL still explicit).

### UI surfaces

- [x] `/dashboard/finance` — settings + cargos filtrados (membresía/clases/matrícula) + pagos + allocations + crear liquidación + mark-paid
- [x] `/dashboard/finance/students/[id]` — student charges/payments (API ownership)
- [x] `/dashboard/finance/teachers/[id]` — teacher allocations/settlements
- [x] Academy revenue-split settings on `/dashboard/finance` (SUPER_ADMIN/DIRECTOR PATCH)
- [x] Auto-generated Charges appear on refresh (no frontend create button)
- [x] Student-facing finance hub (Stage 7) — `/dashboard/student/finance`
- [x] Teacher-facing earnings hub (Stage 8) — `/dashboard/teacher/earnings`

### API (mounted)

| Status | Route | Notes |
| ------ | ----- | ----- |
| `[x]` | `GET/PATCH /finance/settings` | PATCH: SUPER_ADMIN/DIRECTOR only; body `academyPercentage` and/or `classCancellationNoticeHours` (1–720, default 48) (#75) |
| `[x]` | `GET/POST /finance/charges`, `GET /finance/charges/:id`, `POST /finance/charges/:id/cancel` | ownership + finance.*; POST create admin backfill; cancel OPEN (`finance.update`, FIN-P1-01). Charge DTO: `subscriptionId`, `studentName` (#75) |
| `[x]` | `GET/POST /finance/payments`, succeed MANUAL, refunds | Freeze on SUCCEEDED. `POST /finance/payments/:id/refunds` on a membership Payment (MEM-05c): no allocation; subscription → CANCELLED + `accessScope=MEMBERSHIP_ONLY` (7-day policy not enforced) |
| `[x]` | `GET /finance/allocations` (+ `:id`) | read-only immutable |
| `[x]` | `GET/POST /finance/settlements`, mark-paid | OPEN → MARKED_PAID |
| `[x]` | `POST\|GET /finance/webhooks/mercado-pago` | Native MP notification → fetch Payment → validate amount/currency/`external_reference`; `x-signature` required when secret set (always in production); idempotent WebhookEvent |
| `[x]` | `POST /finance/webhooks/stripe` | Native Stripe Event (`checkout.session.*`) → fetch Session → validate amount/currency/`client_reference_id`; `stripe-signature` when secret set; legacy inbox only without live `STRIPE_SECRET_KEY`; idempotent WebhookEvent |
| `[x]` | `POST /classes` + generate | side-effect: auto Charge ONE_TO_ONE when priced + enrolled |
| `[x]` | `POST /groups/:id/students` | side-effect: auto monthly Charge GROUP_120 |

### Product rules (reference)

- Freeze on Payment SUCCEEDED → RevenueAllocation (#44).
- ONE_TO_ONE → Charge per ClassSession; GROUP_120 → Charge per Enrollment + month.
- ARS → MP; USD/EUR → Stripe; MANUAL admin; 1 Payment → 1 Charge.
- Automated payouts, FX, partial refunds, chargebacks, ledger/invoices/taxes = future.

## Stage 7 — Student Experience

**Stage 7A Student Hub MVP: DONE** (self-scoped session APIs + UI).

### UI

- [x] `/dashboard/student` — próxima clase (calendar scoped)
- [x] `/dashboard/student/classes` — próximas / pasadas
- [x] `/dashboard/student/materials` — materiales entitled (READY)
- [x] `/dashboard/student/attendance` — historial read-only
- [x] `/dashboard/student/finance` — charges/payments + Pagar (OPEN)
- [ ] `/dashboard/student/progress` — futuro

### API (mounted)

| Status | Route | Notes |
| ------ | ----- | ----- |
| `[x]` | `GET /students/me` | Session STUDENT → own profile |
| `[x]` | `GET /students/me/materials` | Entitlement via enrollment |
| `[x]` | `GET /students/me/attendance?from&to` | Own rows + class context |
| `[x]` | `GET /students/me/finance` | Curated charges/payments/refunds + summary; no split |
| `[x]` | `POST /students/me/finance/charges/:chargeId/pay` | Owned OPEN → Payment PENDING (currency→provider stub) |
| `[x]` | `GET /students/me/finance/submissions` | Own PaymentSubmission history (T3) |
| `[x]` | `POST /students/me/finance/submissions` | Report transfer receipt metadata; no ledger mutation (T3) |
| `[x]` | `POST /students/me/finance/submissions/:id/receipt/upload` | Presigned PUT intent (`receipts/…`) (T4) |
| `[x]` | `POST /students/me/finance/submissions/:id/receipt/complete` | Head + magic-byte complete (T4) |
| `[x]` | `GET /students/me/finance/submissions/:id/receipt` | Short-lived signed GET for owner (T4) |
| `[x]` | `GET /finance/submissions` | Admin tray list + filters/pagination (`finance.read`) (T5) |
| `[x]` | `GET /finance/submissions/:id` | Admin submission detail (T5) |
| `[x]` | `GET /finance/submissions/:id/events` | Append-only review audit (T5) |
| `[x]` | `GET /finance/submissions/:id/receipt` | Staff signed receipt GET (T5) |
| `[x]` | `POST /finance/submissions/:id/review` | take_under_review / request_correction / reject (`finance.update`) (T5) |
| `[x]` | `POST /finance/submissions/:id/approve` | Ledger approve: MANUAL SUCCEEDED + PAID + allocation (T6) |
| `[x]` | `/dashboard/finance/submissions` | Admin bandeja UI (T5–T6) |
| `[x]` | `GET /classes/calendar` | Reused; student scope by session |
| `[x]` | `/students/me/online-courses*` | See **Online courses (async)** |

### Product rules

- Never trust client `studentId` for hub reads or checkout.
- STUDENT cannot write attendance / materials / classes.
- Student Finance omits academy/teacher split + settlements.
- Checkout creates PENDING only; SUCCEEDED via webhook stub (no student “mark paid”).

## Stage 8 — Teacher Experience

**Stage 8 Teacher Hub MVP: DONE** (self-scoped session APIs + UI).

### UI

- [x] `/dashboard/teacher` — próxima clase + resumen del día
- [x] `/dashboard/teacher/classes` — próximas / pasadas
- [x] `/dashboard/teacher/students` — Assignment ∪ grupos propios
- [x] `/dashboard/teacher/attendance` — historial read-only
- [x] `/dashboard/teacher/materials` — materiales owned
- [x] `/dashboard/teacher/earnings` — allocations + settlements RO

### API (mounted)

| Status | Route | Notes |
| ------ | ----- | ----- |
| `[x]` | `GET /teachers/me` | Session TEACHER → own profile |
| `[x]` | `GET /teachers/me/students` | Assignment ∪ Enrollment |
| `[x]` | `GET /teachers/me/materials` | Group.teacherId ownership |
| `[x]` | `GET /teachers/me/attendance?from&to` | Own ClassSessions |
| `[x]` | `GET /classes/calendar` | Reused; teacher scope by session |
| `[x]` | `GET /finance/allocations` / `settlements` | Forced teacherId from session |
| `[x]` | Group read / roster | Teacher ownership bypass for own groups |

### Product rules

- Never trust client `teacherId` for hub reads.
- TEACHER cannot read other teachers' classes/students/earnings.
- Earnings are read-only (no mark-paid / settings).

## Stage 9 — Production Hardening

**Baseline (Stage 0 + go-live slice): DONE** — `robots.txt`, `sitemap.xml` (incl. `/cursos` + published slugs), healthchecks, structured logging, CI/CD, Sentry optional, notifications, live MP/Stripe when credentials set, `docs/DEPLOY-CHECKLIST.md`.

### Still open (post go-live / ops host)

- [ ] **Ops P0:** Resend QA+PROD + smoke inbox (`OPS_PENDING_OWNER.md`)
- [ ] **Martes:** DNS/TLS `spanish2go.online` + webhooks LIVE + `APP_PUBLIC_URL` canónico
- [ ] Public SEO pages finalized (real content + structured data where justified)
- [ ] Full accessibility audit (WCAG 2.2 AA / screen readers)
- [ ] Full security / authorization-matrix review across all modules
- [ ] Observability beyond Sentry (metrics, tracing, alerting)
- [ ] Shared login-throttle store (multi-replica API)
- [ ] Production host: scheduled backups, restore drill
- [ ] First real SSH production deploy rehearsal (legacy DO; Prod actual = Vercel)

TODO:
- Core Web Vitals budgets.
- Privacy/security documentation (data inventory, retention).
- Automated axe checks in CI.

## Stage 10 — MVP Functional Closure — IN PROGRESS

**Status:** Stage 10 tickets AUTH/TZ/MEET/MAIL/AUDIT complete (Resend QA env
still blocked). See `TODO.md` Stage 10.
**Depends on:** Stage 1 session auth, notifications/Resend, Stage 4 calendar +
Meet/Zoom.

Private / `noindex`. Do not expose tokens or account state via public metadata.

| Status | Route / API surface | Access intent |
| --- | --- | --- |
| `[x]` | `POST /auth/password/forgot` | Public; anti-enumeration; rate limited |
| `[x]` | `POST /auth/password/reset` | Public; single-use token |
| `[x]` | `/recuperar-contrasena` | Public; request reset email |
| `[x]` | `/restablecer-contrasena` | Public; set new password via token |
| `[x]` | `POST /auth/invitations/accept` | Public; activation set-password |
| `[x]` | `POST /auth/invitations/resend` | students/teachers/users create |
| `[x]` | `/activar-cuenta` | Public activation UI |
| `[x]` | `POST /auth/password/change` | Authenticated; all roles |
| `[x]` | `/dashboard/settings` (change password) | Authenticated; form + nav for all roles |
| `[x]` | `PATCH /auth/me/timezone` | Authenticated self; IANA or null |
| `[x]` | `/dashboard/settings` (timezone) | Authenticated; detect + persist |
| `[x]` | Calendar/class UI show viewer TZ | Authenticated (S10-TZ-02) |

Existing `[x]` session routes unchanged: `POST /auth/login`, `POST /auth/logout`,
`GET /auth/me`.

## Stage 11 — Membership Management & Student Reactivation — PLANNED

**Status:** S11-MEM-01..04 done; S11-MEM-05 (checkout + activation on payment) implemented, pending QA/integration run. MEM-06 still planned; automatic lapse (MEM-05b) available as ops endpoint + GitHub Action scheduler (needs secrets per env) (`TODO.md` Stage 11).
**Depends on:** Stage 1 auth, Stage 6 Finance (payments), existing Nivel Plata UI
(`/dashboard/membership` UI-only today).
**Boundary:** separate from Stage 10 and from org scopes (#56).

Private / `noindex`. Catalog must not be a public marketing route.

| Status | Route / API surface | Access intent |
| --- | --- | --- |
| `[x]` | `/dashboard/membership` | Catalog API + admin panel (MEM-02); student title/nav «Mi membresía» (MEM-03); student panel + checkout (MEM-05/05d); AMP-05 teacher picker under membership (#70). Schema #65. |
| `[x]` | `GET /membership/catalog` | Any authenticated role; active plans only, sorted, + shared benefits. Prices as minor-unit strings. |
| `[x]` | `GET /membership/plans`, `GET /membership/plans/:id` | SUPER_ADMIN, DIRECTOR, ADMINISTRATIVE (read-only; incl. inactive). TEACHER/STUDENT → 403. |
| `[x]` | `POST /membership/plans` | SUPER_ADMIN + DIRECTOR. `code` unique + immutable (UI to create plans: not yet). |
| `[x]` | `PATCH /membership/plans/:id` | SUPER_ADMIN + DIRECTOR. Edits name/price/currency/equivalent/savings/highlights/recommended; never mutates subscriptions or charges. |
| `[x]` | `GET /membership/plans/:id/history` | SUPER_ADMIN + DIRECTOR only (ADMINISTRATIVE/TEACHER/STUDENT → 403; unknown/malformed id → 404). Append-only price/copy audit of the live plan, newest first (`revisions[]`: name, billingPeriod, amountMinor, currency, monthlyEquivalentMinor, savingsPercent, highlights, changedByUserId/Name, createdAt). Read-only: PATCH/PUT/POST/DELETE on this path do not exist (404). Never affects subscriptions (MEM-06). |
| `[x]` | `POST /membership/plans/:id/activate` · `/deactivate` | SUPER_ADMIN + DIRECTOR. Idempotent; last active plan cannot be deactivated (409). |
| `[x]` | `PATCH /membership/plans/reorder` | SUPER_ADMIN + DIRECTOR. Body `{ orderedIds }` must list every plan once. |
| `[x]` | Admin membership plans UI (`/dashboard/membership` panel) | SUPER_ADMIN + DIRECTOR create («Crear plan») and edit; ADMINISTRATIVE read-only (S11-MEM-02). «Historial» per plan (fecha, precio, modificado por; SUPER_ADMIN/DIRECTOR only, MEM-06) |
| `[x]` | Student nav «Mi membresía» | STUDENT → `/dashboard/membership` (MEM-03); MEMBERSHIP_ONLY students only see «Mi membresía» + «Configuración» (MEM-04) |
| `[~]` | Limited inactive-student shell (membership + checkout only) | `Student.accessScope=MEMBERSHIP_ONLY` (#66). Web `AccessScopeGate` redirects every `/dashboard/**` except `/dashboard/membership` and `/dashboard/settings`. Reactivation (→ FULL) is automatic on payment SUCCEEDED (MEM-05); lapse (→ MEMBERSHIP_ONLY) runs via `POST /membership/subscriptions/lapse-expired` (MEM-05b; daily GitHub Action once secrets are configured) or staff PATCH. |
| `[x]` | API guard for `MEMBERSHIP_ONLY` students | `authenticate()` → 403 `ACADEMIC_ACCESS_PAUSED` outside allowlist: `/auth/*`, `GET /membership/catalog`, `/students/me/membership*` (MEM-05/05d routes, incl. `/submissions*`), `/notifications*`. Staff always FULL. |
| `[x]` | `PATCH /students/:id/access-scope` | SUPER_ADMIN + DIRECTOR only. Body `{ accessScope: 'FULL' \| 'MEMBERSHIP_ONLY' }`; does not touch `User.isActive`. QA/support (payment success flips to FULL automatically since MEM-05). |
| `[x]` | `GET /students/me/teachers` | STUDENT + FULL (AMP-05/#70). Catálogo sanitizado filtrado por nivel + disponibilidad. |
| `[x]` | `GET /students/me/teacher` | STUDENT + FULL. Assignment propia + ficha sanitizada (null si sin asignar). |
| `[x]` | `POST /students/me/teacher` | STUDENT + FULL. Autoasignación 1:1 (MEJ-01); sin `assignments.create`. |
| `[x]` | `GET /students/me/membership` | STUDENT only (incl. MEMBERSHIP_ONLY; TEACHER/staff 403). `{ accessScope, subscription \| null, openCharge \| null }`. |
| `[x]` | `POST /students/me/membership/checkout` | STUDENT only. Body `{ planId }`. Creates `PENDING_PAYMENT` subscription (frozen price) + OPEN Charge (`subscriptionId`, no teacher). 201 new / 200 idempotent same plan; 409 if ACTIVE/PAUSED/PAST_DUE-other or payment in flight. Never grants access. |
| `[x]` | `POST /students/me/membership/charges/:chargeId/pay` | STUDENT only; only own membership Charges (else 404). Same provider flow as `/students/me/finance/charges/:chargeId/pay` (blocked for MEMBERSHIP_ONLY), PSP return → `/dashboard/membership?paid=1`. |
| `[x]` | `GET/POST /students/me/membership/submissions` | STUDENT only (incl. MEMBERSHIP_ONLY; TEACHER/staff 403). GET lists own submissions on membership Charges (`?chargeId=` optional; non-membership rows are never returned). POST = same body as `/students/me/finance/submissions`; Charge must be an owned membership Charge (else 404) and OPEN. Never grants access (MEM-05d). |
| `[x]` | `POST /students/me/membership/submissions/:id/receipt/upload` · `/complete`, `GET .../receipt` | STUDENT only; own submission on a membership Charge (else 404). Presigned PDF/JPG/PNG/WebP ≤ 5 MB, magic-byte check on complete, signed download (MEM-05d). |
| `[x]` | Staff approval of a membership receipt | Existing `POST /finance/submissions/:id/approve` (`finance:update`; SUPER_ADMIN/DIRECTOR bypass) → MANUAL Payment → `succeedPayment` → subscription `ACTIVE` + `accessScope=FULL` (same path as PSP pay). |
| `[x]` | Reactivation after payment succeeded | System: `succeedPayment` on a membership Charge → subscription `ACTIVE` + `Student.accessScope=FULL` in the same transaction; no RevenueAllocation (MEM-05). |
| `[~]` | `POST /membership/subscriptions/lapse-expired` | SUPER_ADMIN + DIRECTOR session, **or** header `x-cron-secret` = `MEMBERSHIP_LAPSE_CRON_SECRET` (timing-safe, ≥32 chars; unset → 403, wrong → 401; no other membership route accepts it). TEACHER/ADMINISTRATIVE/STUDENT → 403. Ops trigger for the commercial lapse (MEM-05b): ACTIVE/PAST_DUE with `currentPeriodEnd <= now` → `EXPIRED` + `Student.accessScope=MEMBERSHIP_ONLY`; in-period rows untouched. Idempotent; returns `{ lapsed, subscriptionIds }`. Scheduler: `.github/workflows/membership-lapse.yml` (daily `15 6 * * *` UTC + manual; skips if `MEMBERSHIP_LAPSE_API_URL` / `MEMBERSHIP_LAPSE_CRON_SECRET` are unset) — configure per QA/Prod. |
| `[ ]` | Renewal charges / `PAST_DUE` transition | System job (auto-renewal out of scope of MEM-05b) |
| `[ ]` | Plan/price history (read) | SUPER_ADMIN + DIRECTOR |

Staff keep «Membresía» under Academia; students use «Mi membresía». TEACHER has
no membership nav (soft gate on page).

## Organizational scopes (multi-director tracks) — PLANNED

**Status:** design only (`docs/DECISIONS.md` #56). No routes implemented.
**Stage:** post-MVP product slice (single academy; scoped visibility).
**Depends on:** Stage 1 authz, Stage 2–4 registries, Stage 6 Finance (status
redaction only for track directors).

Purpose: General Director sees all scopes; track directors manage teachers,
students, groups, classes, and assignments **within** their scope; Finance UI
for track directors shows payment/settlement **status without amounts**.

Planned (names indicative until implementation):

| Status | Route / API surface | Access intent |
| --- | --- | --- |
| `[ ]` | Scope catalog / membership admin | SUPER_ADMIN + General Director |
| `[ ]` | Teacher/student/group/class create & list (scoped) | Track director: own scope; General: all |
| `[ ]` | Assignments create/update (intra-scope only) | Track director + General |
| `[ ]` | Reassign teacher/student **between** scopes | General Director / SUPER_ADMIN only |
| `[ ]` | Finance admin status projection (no amounts) | Track director read |
| `[ ]` | Existing `/dashboard/finance*` amounts + mutations | General Director / SUPER_ADMIN (unchanged intent) |
| `[ ]` | Optional: report financial inconsistency to General | Track director → General (later) |

Private dashboard routes remain `noindex`. Do not expose scope membership or
finance status via public metadata.

## Future — Explicitly Not MVP

- [ ] Native video classroom
- [ ] AI language tutor
- [ ] Gamification
- [ ] Internal messaging/chat
- [ ] Mobile app
- [ ] Public teacher marketplace
- [ ] Automated teacher payouts
- [ ] Advanced CRM
- [ ] Advanced certification
- [ ] Automated Zoom provisioning (Google Meet create/update/delete + description shipped)
- [ ] Advanced analytics
- [ ] Organizational scopes / multi-director tracks (see section above + #56)
