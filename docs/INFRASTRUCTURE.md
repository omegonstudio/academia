# Infrastructure

## Environments

Three tiers: local Dev, hosted QA, hosted Prod. Never mix databases or secrets.

| Entorno | Rama | Frontend / API | DB | `ACADEMIA_ENV` | Integrations |
| --- | --- | --- | --- | --- | --- |
| Dev | `dev` + `feature/*` | Local Compose | Postgres local | `local` | stubs / local sandbox |
| QA | `qa` | Vercel project `academia` — `https://spanish2go.omegon.com.ar` | Neon **QA** | `qa` | Resend/MP/Stripe **test**, Meet/Zoom test |
| Prod | `main` | Vercel project `academia-prod` — `https://spanish2go.online` | Neon **PROD** | `production` | Resend/MP/Stripe/Meet/Zoom **live** |

```text
Local ≠ Neon QA ≠ Neon PROD
feature/* → dev → qa → main
```

`NODE_ENV=production` on both Vercel projects (Secure cookies). Tier is
`ACADEMIA_ENV` (`local` | `qa` | `production`). Live payment-key rules apply
only when `ACADEMIA_ENV=production`.

DigitalOcean Compose remains a **future** migration when free-tier Vercel/Neon
is no longer enough — not the current Prod host.

Secrets, payment credentials, JWT/session secrets, storage keys, and internal
URLs are environment-specific. Do not promote a QA value into Prod.

### Local Compose (developer machine)

Still the day-to-day loop. Isolated by construction via `COMPOSE_PROJECT_NAME`.

|                    | Development (local)            | Production Compose (future host)  |
| ------------------ | ------------------------------ | --------------------------------- |
| Compose project    | `academia-dev`                 | `academia-prod`                   |
| Database volume    | `academia-dev_db_data_dev`     | `academia-prod_db_data`           |
| Object storage     | MinIO service + `minio_data_dev` | DigitalOcean Spaces (external)  |
| Database host port | published (`5433` by default)  | **not published** (internal only) |
| API host port      | published (`4000`)             | **not published** (internal only) |
| Web host port      | `3000`                         | `3000`, behind a TLS terminator   |
| MinIO ports        | `9000` (API) / `9001` (console)| **not present**                   |
| Images             | `*.dev.Dockerfile`, bind mounts | multi-stage, immutable, non-root |
| Payment mode       | sandbox / test (later stages)  | live (later stages)               |
| Seed data          | optional (`LOAD_SEED_DATA`)    | forbidden — refuses to start      |

Isolation rests on `COMPOSE_PROJECT_NAME`, which namespaces volumes and networks.
`scripts/compose.sh` derives it from the environment you name, so a development
command cannot attach to production data, and every script prints the project it
is about to act on.

To run an extra stack alongside these two — a staging check, or a rehearsal of a
production change — export `ACADEMIA_PROJECT` for that one command:

```bash
ACADEMIA_PROJECT=academia-staging ./scripts/prod-up.sh
```

The override is deliberately *not* `COMPOSE_PROJECT_NAME`: that variable is
widely used and may already be exported in a shell for something else, and
inheriting it would silently aim a destructive command such as
`dev-down.sh --volumes` at the wrong stack.

Nothing is shared between environments: not the database, credentials, secrets,
API keys, session secrets, internal URLs or user data.

## Compose files

```
docker-compose.yml         base topology, never used alone
docker-compose.dev.yml     development override
docker-compose.prod.yml    production override
```

Always combined, which the scripts do for you:

```bash
# Preferred (sets COMPOSE_PROJECT_NAME=academia-dev, waits for healthy):
npm run dev

# Bare compose (when .env has COMPOSE_FILE from .env.example):
docker compose up --build -d

# Equivalent raw compose (never use either file alone):
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build -d
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

Running `docker compose -f docker-compose.dev.yml …` **alone** fails with
`has neither an image nor a build context` — that is expected: the base file owns
health/env wiring; the override owns `build`/`ports`/`volumes`.

### Dev `node_modules` anonymous volumes

`docker-compose.dev.yml` bind-mounts sources and `package-lock.json`, and keeps
`/app/node_modules` in anonymous volumes so the host install cannot fight the
container. Those volumes are seeded once from the image. After dependency
changes, the API/web **dev entrypoints** compare a hash of `package-lock.json`
and re-run `npm ci` when it drifts (`docker/sync-node-modules.sh`). Rebuild +
recreate the service after adding packages (`npm run dev`, or recreate `api`/`web`);
do **not** delete the named PostgreSQL volume.

The API also mounts an anonymous volume at `/app/apps/api/src/generated` so
`prisma generate` is not blocked by root-owned gitignored files left on the host
from an earlier container run. If host `npm run build` / `prisma generate` hits
`EACCES` on that tree, clear it with the **native** Docker socket (not Desktop's
VM root mapping) and regenerate:

```bash
DOCKER_HOST=unix:///var/run/docker.sock docker run --rm \
  -v "$PWD/apps/api/src/generated:/out" \
  -e HOST_UID="$(id -u)" -e HOST_GID="$(id -g)" \
  alpine:3.20 sh -c 'rm -rf /out/*; chown "$HOST_UID:$HOST_GID" /out'
npm run prisma:generate -w @academia/api
```

### Regenerating Prisma Client in Docker (dev) after a schema/migration change

Host `prisma generate` does **not** update the client inside the API container
(the anonymous volume shadows `apps/api/src/generated`). Safe procedure — does
**not** delete the PostgreSQL volume and does **not** re-author migrations:

1. Confirm migration status (read-only / deploy is idempotent):
   `docker compose -f docker-compose.yml -f docker-compose.dev.yml exec api \
     npx prisma migrate status`
2. Apply pending migrations if any (never invent a new migration here):
   `docker compose … exec api npx prisma migrate deploy`
3. Regenerate the client **inside** the API container:
   `docker compose … exec api npx prisma generate`
   Or simply **restart** the API service so `docker/api-dev-entrypoint.sh` runs
   `prisma generate` + `migrate deploy` on startup.
4. Confirm the API is healthy (`GET /health`).

Do **not** remove the named Postgres volume (`db_data_dev`) to “fix” Prisma.

Startup is ordered by health, not by luck: `db` healthy → `api` healthy → `web`.
MinIO is **development-only** and lives under Compose profile `materials`
(`docker compose --profile materials up`). Auth, membership UI, and most routes
do not need MinIO. Production API talks to DigitalOcean Spaces via the same
`S3_*` environment variables.

Web smoke (session + membership, no payments):

```bash
npm run smoke    # scripts/smoke-web.sh — requires SUPERADMIN_* in .env
```

If host ports `3000` / `4000` / `5433` are already taken (stale `docker-proxy`
from an old stack), free them or override for one run:

```bash
POSTGRES_PORT=15433 API_PORT=14000 WEB_PORT=13000 npm run dev
WEB_PORT=13000 npm run smoke
```

### Object storage (Materials — Stage 5B)

|                    | Local Compose                       | Hosted DEV                         | Production                |
| ------------------ | ----------------------------------- | ---------------------------------- | ------------------------- |
| Provider           | MinIO (`minio` Compose; `quay.io/minio/*`) | Spaces/S3 **DEV** bucket/prefix | DigitalOcean Spaces **PROD** |
| Endpoint (typical) | `http://minio:9000` + `S3_PUBLIC_ENDPOINT` | Spaces DEV regional endpoint | Spaces PROD regional endpoint |
| Bucket             | `academia-materials` (`minio-init`) | e.g. `academia-materials-dev` | e.g. `academia-materials-prod` |
| Credentials        | Compose defaults (`academia-dev-*`) | DEV Spaces keys (secrets) | PROD Spaces keys (secrets) |
| Path style         | `S3_FORCE_PATH_STYLE=true`          | usually `false` | usually `false` |

Host tooling against MinIO: API `http://127.0.0.1:9000`, console
`http://127.0.0.1:9001`. Compose sets `S3_ENDPOINT=http://minio:9000` for
server-side ops and `S3_PUBLIC_ENDPOINT=http://127.0.0.1:9000` so presigned
URLs work from the host browser. See `.env.example`. Never promote MinIO sample
keys to production (`evaluateConfiguration` rejects them when
`NODE_ENV=production`). Never point DEV at the PROD bucket (or the reverse).

### How the browser reaches the API

```text
Browser → Next.js (same-origin /api/*) → API_INTERNAL_URL → PostgreSQL
```

The browser only ever talks to the web origin. The App Router handler
`apps/web/src/app/api/[...path]/route.ts` proxies `/api/*` to `API_INTERNAL_URL`
at **request time**, so requests stay same-origin: the session cookie needs no
`SameSite=None`, CORS stays empty, and cookies remain `HttpOnly` + `SameSite=Lax`
(`Secure` when the API runs with `NODE_ENV=production`).

`API_INTERNAL_URL` is a **runtime** variable for both the proxy and
`getSession()`. Default in Compose is the service name `http://api:4000`.

`NEXT_PUBLIC_APP_URL` remains a **build** input: Next.js inlines `NEXT_PUBLIC_*`
into the client bundle, so canonicals, Open Graph URLs, `robots.txt` and
`sitemap.xml` would otherwise ship as `http://localhost:3000`.
`docker-compose.prod.yml` passes it through `build.args` (and still passes
`API_INTERNAL_URL` as a build arg for image parity; only the runtime value is
required for the proxy).

### Vercel QA + Prod (Services: web + API + Neon)

Architecture (see decisions #46 / #54):

```text
Browser → Vercel service `web` (Next)
            │  /api/* Route Handler proxy
            ▼
          API_INTERNAL_URL (service binding) → service `api` (Express / Fluid)
                                                  │
                                                  ▼
                                               Neon (QA or PROD project)
```

Root [`vercel.json`](../vercel.json) defines both services. Public rewrites
send all browser traffic to `web` only; `api` stays internal via the binding.
The API Fluid entry is the CJS bundle written to `apps/api/server.cjs` by
`apps/api/scripts/build-vercel-bundle.mjs` (ESM sources cannot be the Fluid
entrypoint as-is).

#### Vercel project settings (monorepo)

| Setting | QA (`academia`) | Prod (`academia-prod`) |
| --- | --- | --- |
| Root Directory | *(empty)* | *(empty)* |
| Config | `vercel.json` Services | same |
| Production Branch | `qa` | `main` |
| Node.js | 22 | 22 |
| Custom domain | `spanish2go.omegon.com.ar` | `spanish2go.online` |
| Neon | QA database | **separate** PROD database |

Do **not** set Root Directory to `apps/web` when using Services.

#### Environment variables (both projects)

| Variable | Service | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | web | Canonical URL for that tier. Rebuild after change. |
| `API_INTERNAL_URL` | web | **Injected by binding** — do not set manually. |
| `DATABASE_URL` | api | Neon **pooled** (`-pooler`) for that tier only. |
| `DATABASE_URL_UNPOOLED` | api | Neon **direct** (`prisma migrate deploy`). |
| `AUTH_SECRET` | api | Per-tier `openssl rand -base64 48`. |
| `NODE_ENV` | api | `production` (Secure cookies). |
| `ACADEMIA_ENV` | api | `qa` or `production`. |
| `SUPERADMIN_*` / `DIRECTOR_*` | api | Bootstrap when set (≥12 chars). |
| `LOAD_SEED_DATA` | api | `false`. |
| `APP_PUBLIC_URL` | api | Same origin as `NEXT_PUBLIC_APP_URL`. |
| `ACADEMY_TIMEZONE` | api | Default `America/Argentina/Buenos_Aires`. |
| `S3_*` | api | Omit until materials bucket for that tier exists. |
| Payments / Resend / Meet / Zoom | api | **Test** on QA; **live** on Prod. |

Operator checklist: [`docs/DEPLOY-CHECKLIST.md`](DEPLOY-CHECKLIST.md).

### Notifications + payments env (API host)

| Variable | DEV | PROD |
| --- | --- | --- |
| `NOTIFICATIONS_ENABLED` | `true` for demos | `true` |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | DEV sender | PROD sender |
| `APP_PUBLIC_URL` | Vercel DEV URL | production HTTPS origin |
| `GOOGLE_MEET_CLIENT_ID` / `_SECRET` / `_REFRESH_TOKEN` | optional (DEV calendar) | optional (PROD calendar) |
| `GOOGLE_MEET_CALENDAR_ID` | optional (`primary`) | optional (`primary`) |
| `ZOOM_ACCOUNT_ID` / `ZOOM_CLIENT_ID` / `ZOOM_CLIENT_SECRET` | optional (S2S OAuth) | optional (S2S OAuth) |
| `ZOOM_HOST_USER_ID` | optional (host user id/email) | optional (host user id/email) |
| `MERCADOPAGO_*` / `STRIPE_*` | sandbox/test | **live** only |
| `SENTRY_DSN` | optional | recommended |

Director/SuperAdmin can edit student-facing email copy under **Configuración**
(`GET`/`PATCH /email-templates`). Placeholders: `{{displayName}}`,
`{{studentName}}`, `{{teacherName}}`, `{{roleLabel}}`, `{{when}}`,
`{{meetingUrl}}`, `{{loginUrl}}`.

Google Meet: when credentials are set, creating/updating a class with
`createGoogleMeet: true` creates a Calendar event + Meet link for the class
interval, stores `googleCalendarEventId`, and can send a free-text
`meetingDescription` (with URLs) as the Calendar description. Reschedule /
description edits sync the event; `removeGoogleMeet` or soft-delete removes it
(best-effort). Notifies enrolled students (and the teacher) with the
`CLASS_MEETING_LINK` template when the meeting URL is newly set.

Zoom (Server-to-Server OAuth): `ZOOM_ACCOUNT_ID`, `ZOOM_CLIENT_ID`,
`ZOOM_CLIENT_SECRET`, and `ZOOM_HOST_USER_ID` are **API-host only** (Compose
`api` service / GitHub Secrets — never `NEXT_PUBLIC_*`, never the web image).
All four must be non-empty or the Zoom meeting service stays disabled; partial
values do not enable calls. Empty Zoom env must not block API boot or Google
Meet. Class routes use `createZoom` / `removeZoom`; when `GOOGLE_MEET_*` is also
set, Zoom classes get a Calendar link event (Zoom URL, no Hangouts Meet).

Empty payment credentials keep stub providers (local/CI). Webhook signature
checks run only when the corresponding webhook secret is non-empty.

#### Neon + first migrate (hosted DEV)

1. Install **Neon** from the Vercel Marketplace and connect it to the project
   (Production env for the `dev` branch deploy).
2. Confirm `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct) are set.
3. From a machine with the unpooled URL: `npm run db:deploy`.
4. Redeploy so the API cold-starts and runs identity bootstrap when passwords
   are set.

`CORS_ALLOWED_ORIGINS` stays empty while the browser uses the Next proxy.
Materials remain optional until `S3_*` points at a DEV bucket.

## Configuration and secrets

All configuration comes from environment variables. `apps/api/src/config/env.ts`
is the single contract: a Zod schema parsed once at boot, which refuses to start
on an invalid environment and never echoes a value into an error message.

Cross-field invariants live in `evaluateConfiguration()` and are used twice: at
boot (fatal in production) and by `/health` (reported as
`configuration: fail`). In production the process refuses to start if
`AUTH_SECRET` still holds the `.env.example` sample value, or if
`LOAD_SEED_DATA` is true.

Rules:

- `.env.example` is committed and contains no real value. CI enforces this.
- `.env`, `.env.local`, `.env.*` are gitignored. CI fails if one is tracked.
- Production values live in the server's `.env` (managed out of band) or in
  GitHub Secrets. They never pass through a workflow log.
- Generate secrets with `openssl rand -base64 48`.
- Compose interpolates `$VAR` / `${VAR}` in `.env` values. Write a literal
  `$` as `$$`. The recommended generator never emits `$`; pasting a password
  that contains one without escaping rewrites the secret (silently when the
  name exists in the host environment).

`NEXT_PUBLIC_APP_URL` is a build-time input for the web image (inlined into the
client bundle). `API_INTERNAL_URL` is read at runtime by the `/api` proxy and by
`getSession()`; Compose still passes it as a build arg for convenience and sets
it on the running web container.

### `DATABASE_URL` has two forms

This is the one piece of configuration that differs by caller:

- **Containers** — Compose passes the discrete `POSTGRES_*` variables, and each
  entrypoint assembles the URL with `docker/database-url.mjs`, targeting
  `db:5432`. The `POSTGRES_*` variables are the single source of truth for
  credentials.
- **Host tooling** (`npm run db:migrate` from your shell) — uses the
  `DATABASE_URL` in `.env`, which targets `localhost:${POSTGRES_PORT}`.

Containers assemble the URL rather than receive it assembled because a password
cannot be safely interpolated into one. `openssl rand -base64` emits `/`, which
makes the URL unparseable; `database-url.mjs` percent-encodes every component and
validates the port. The assembled URL is captured into a variable and never
echoed, so it stays out of logs and process listings.

For a managed database whose provider issues a ready-made connection string, set
`DATABASE_URL_OVERRIDE`. It is passed through verbatim, so it must already be
correctly encoded.

Two guards back this up: `describeDatabaseUrlProblem()` in
`apps/api/src/config/env.ts` rejects a malformed URL, and
`apps/api/src/config/preflight.js` runs in the entrypoint *before* migrations, so
a misconfiguration fails immediately with a named reason instead of exhausting 30
connection retries. Neither ever prints a value.

### GitHub Secrets

Only what is needed to reach the host:

| Secret           | Purpose                                     |
| ---------------- | ------------------------------------------- |
| `DEPLOY_SSH_KEY` | Private key for the deployment user         |
| `DEPLOY_HOST`    | Production hostname or IP                   |
| `DEPLOY_USER`    | SSH user (unprivileged, may run Docker)     |
| `DEPLOY_PATH`    | Absolute path to the checkout on the server |

Plus the repository variable `PRODUCTION_URL`, used for the post-deploy check.

Application secrets are intentionally **not** GitHub Secrets: keeping them in the
server's `.env` means a compromised workflow cannot leak a database or payment
credential.

## Database and migrations

PostgreSQL 17. Prisma 7 with the `pg` driver adapter; the connection URL is
supplied at runtime through `prisma7.config.ts`.

Naming convention: tables, columns and enum types are snake_case in the database
(via `@map` / `@@map`), while the generated TypeScript client stays camelCase.
PostgreSQL folds unquoted identifiers to lowercase, so a camelCase column has to
be double-quoted in every hand-written query — in `psql`, during a restore, or
from a reporting tool. Models added in later stages must follow this.

Migrations are committed SQL under `apps/api/prisma/migrations/`, applied in
order with `prisma migrate deploy`:

- **Authoring** is an explicit developer action: `npm run db:migrate`.
- **Applying** happens in the API container entrypoint, retried while the
  database settles, and fails the container if it cannot complete.
- A container never generates a migration. `migrate deploy` only applies what is
  committed, so it cannot invent or reorder a change.
- CI applies every migration to an empty PostgreSQL on each run, which is what
  proves they are reproducible.

Destructive statements (`DROP DATABASE`, `DROP TABLE`, `TRUNCATE`) never appear
in an automated path. The only destructive tool is
`scripts/db-restore.sh`, which requires typing `RESTORE-PRODUCTION` to touch
production.

Development seed data is gated behind `LOAD_SEED_DATA` and is rejected in
production.

## Healthchecks

| Service    | Check                                                      |
| ---------- | ---------------------------------------------------------- |
| PostgreSQL | `pg_isready -U $POSTGRES_USER -d $POSTGRES_DB`              |
| API        | `GET /health` — 200 only when the database answers `SELECT 1` |
| Web        | `GET /` returns 200                                        |

The API healthcheck uses the real contract rather than a page that happens to
return 200, so a database outage marks the container unhealthy. With a 15 s
interval and 5 retries, a sustained outage flips the container after roughly
75 s — long enough not to flap on a transient blip.

The web image sets `HOSTNAME=0.0.0.0`. Next.js' standalone server otherwise binds
to `$HOSTNAME`, which Docker sets to the container ID; that resolves to a single
interface, so the loopback probe cannot connect and the container never reports
healthy even while serving traffic normally.

`scripts/health-check.sh` verifies all three container states plus the `/health`
body, and exits non-zero. The production deploy runs it.

## Logging

`pino`, structured JSON to stdout, collected by Docker.

Redaction is configured centrally in `apps/api/src/lib/logger.ts`:
`authorization` and `cookie` headers, `set-cookie`, and any `password`,
`passwordHash`, `token`, `secret`, `AUTH_SECRET`, `DATABASE_URL` or
`SUPERADMIN_PASSWORD` field. `no-console` is an ESLint error, so nothing bypasses
the logger.

Health probes are excluded from request logging to keep the signal readable.
Error tracking, metrics, tracing and alerting are Stage 9; the logger is the seam
they attach to.

## CI

`.github/workflows/ci.yml` runs on every pull request to `dev` or `main`, and on
every push to those branches (see `docs/BRANCHING.md`):

| Job                | What it proves                                                     |
| ------------------ | ------------------------------------------------------------------ |
| `verify`           | install → build shared → generate client → lint → typecheck → unit tests → build |
| `integration`      | migrations apply to an empty PostgreSQL, then the integration suite |
| `docker`           | both production images build from a clean context                  |
| `secrets-hygiene`  | no tracked `.env`, no filled-in secret in `.env.example`, no key material |

Action versions are pinned by major tag, npm downloads are cached, and every job
fails the run on error.

Frontend + API DEV deploy is **not** in GitHub Actions: Vercel Services deploys
`web` + `api` from `dev` when the Vercel project is connected. CI still validates every push
and PR.

## Production deployment

```
feature/*  →  PR  →  dev  →  CI + Vercel DEV  →  validation
                              ↓
                         PR dev → main  →  CI  →  DigitalOcean PROD (future)
```

Never commit product work directly to `main`. Stage work integrates on `dev`
first; promote a finished Stage (or explicit slice) with a PR `dev` → `main`.
Full rules: `docs/BRANCHING.md`.

`.github/workflows/production.yml` triggers only on push to `main` or a manual
dispatch. It calls `ci.yml` as a reusable workflow, so deployment cannot happen
unless the identical checks pass — no duplicated pipeline definition.

**DigitalOcean PROD is the intended production home** (API + Next.js +
PostgreSQL on owned infrastructure). The workflow today is a Compose-over-SSH
gate prepared for that host; do not treat it as a live DigitalOcean provisioner
until the server and GitHub Environment secrets exist. Do not deploy production
from `dev`.

The deploy job:

1. binds to the `production` GitHub Environment (reviewers, wait timers and
   environment secrets apply);
2. connects over SSH with a pinned host key;
3. resets the server checkout to the exact deployed commit;
4. asserts the server `.env` exists;
5. runs `scripts/prod-up.sh` — build → db → api (migrations in the entrypoint) →
   web → `health-check.sh`;
6. verifies the public URL responds.

Deployments never run concurrently and are never cancelled midway: an interrupted
migration is worse than a queued deploy.

### Server prerequisites

- Docker and Docker Compose.
- A git checkout at `DEPLOY_PATH` whose `origin` is this repository.
- A `.env` in that directory with production values, readable only by the deploy
  user (`chmod 600`).
- A TLS terminator (nginx, Traefik or Caddy) in front of the published web port.
  The compose stack does not terminate TLS.

### Rollback

```bash
cd "$DEPLOY_PATH"
git log --oneline -10          # find the last good commit
git reset --hard <good-sha>
./scripts/prod-up.sh           # rebuild, restart, re-verify health
```

Rolling back application code is safe. Rolling *back* a migration is not
automatic: forward-only migrations are the default, and a schema change that must
be undone needs a new migration that reverses it. If a deployment fails, the
previous containers keep serving until the new ones are healthy.

Before any risky deployment, take a backup: `./scripts/db-backup.sh prod`.
