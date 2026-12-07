# Deployment checklist — Academia

## Environments (never mix)

| | Local Dev (`dev`) | QA (`qa`) | Prod (`main`) |
| --- | --- | --- | --- |
| Host | Docker Compose | Vercel project `academia` | Vercel project `academia-prod` |
| Database | Postgres local | Neon **QA** | Neon **PROD** |
| `ACADEMIA_ENV` | `local` | `qa` | `production` |
| `NODE_ENV` (API) | `development` | `production` | `production` |
| Payments | stubs / optional sandbox | MP/Stripe **test** | MP/Stripe **live** |
| Email | optional | Resend test/DEV sender | Resend PROD sender |
| Domain | localhost | `*.vercel.app` (or QA custom) | **custom domain** |

```text
Local ≠ Neon QA ≠ Neon PROD
feature/* → dev → qa → main
```

DigitalOcean Compose remains a **future** migration path (see `docs/INFRASTRUCTURE.md`).

---

## Vercel QA (`academia`, branch `qa`)

### 1. Project

- [ ] Root Directory **empty** (repo root).
- [ ] Production Branch = **`qa`**.
- [ ] Node.js 22.
- [ ] Deploy uses root [`vercel.json`](../vercel.json) (services `web` + `api`).
- [ ] SSO / Deployment Protection disabled (or shareable) for director access.

### 2. Neon QA

- [ ] Dedicated Neon database (not Prod).
- [ ] `DATABASE_URL` pooled + `DATABASE_URL_UNPOOLED` direct on Vercel Production scope.
- [ ] `npm run db:deploy` with unpooled URL after schema changes.

### 3. Environment (Production scope of QA project)

- [ ] `ACADEMIA_ENV=qa`
- [ ] `NODE_ENV=production`
- [ ] `NEXT_PUBLIC_APP_URL` / `APP_PUBLIC_URL` = QA origin
- [ ] `AUTH_SECRET` unique to QA
- [ ] `SUPERADMIN_*` / `DIRECTOR_*` (≥12)
- [ ] `LOAD_SEED_DATA=false`
- [ ] Do **not** set `API_INTERNAL_URL` manually
- [ ] Optional: Resend DEV, MP/Stripe **TEST**, Meet/Zoom test, S3 QA
- [ ] Omit live payment keys

### 4. Smoke

- [ ] `/api/health` → `configuration: pass`, `database: pass`
- [ ] `/login` → Director dashboard
- [ ] Tell testers: materials off until `S3_*`; payments are sandbox unless configured

Webhook base (when sandbox enabled):

- `https://<qa-host>/api/finance/webhooks/mercado-pago`
- `https://<qa-host>/api/finance/webhooks/stripe`

---

## Vercel Prod (`academia-prod`, branch `main`)

### 1. Project

- [ ] New Vercel project linked to the same GitHub repo.
- [ ] Root Directory **empty**.
- [ ] Production Branch = **`main`**.
- [ ] Node.js 22.
- [ ] Same [`vercel.json`](../vercel.json) Services.
- [ ] Custom domain attached + TLS.

### 2. Neon PROD

- [ ] **Separate** Neon project/branch from QA.
- [ ] Pooled + unpooled URLs on Vercel Production scope only.
- [ ] `npm run db:deploy` against PROD unpooled URL before first traffic.

### 3. Environment

- [ ] `ACADEMIA_ENV=production`
- [ ] `NODE_ENV=production`
- [ ] `NEXT_PUBLIC_APP_URL` / `APP_PUBLIC_URL` = `https://<custom-domain>`
- [ ] `AUTH_SECRET` Prod-only (never reuse QA)
- [ ] Bootstrap identities
- [ ] `LOAD_SEED_DATA=false`
- [ ] `NOTIFICATIONS_ENABLED=true` + Resend **PROD** domain/sender
- [ ] Mercado Pago + Stripe **live** + webhook secrets pointing at Prod URLs
- [ ] Optional: `GOOGLE_MEET_*`, `ZOOM_*`, S3/Spaces PROD, `SENTRY_DSN`

### 4. Smoke

- [ ] `/api/health` ok
- [ ] Login SuperAdmin / Director
- [ ] (When providers live) one sandbox-free checkout rehearsal under supervision

Webhook base:

- `https://<custom-domain>/api/finance/webhooks/mercado-pago`
- `https://<custom-domain>/api/finance/webhooks/stripe`

### 5. Promote

1. Validate on QA (`dev` → `qa`).
2. PR `qa` → `main` after director/operator OK for user-facing slices.
3. Confirm Vercel Prod deployment + health.

---

## Future: DigitalOcean PROD (deferred)

Keep `.github/workflows/production.yml` and Compose prod docs as the migration
path when Vercel/Neon free tiers are insufficient. Do not mix DO secrets with
Vercel Prod Neon. Prerequisites remain in git history / `docs/INFRASTRUCTURE.md`
(Compose prod section).

## Rollback (Vercel)

- Instant Rollback in the Vercel dashboard to the previous Ready deployment.
- Forward-only migrations: undo with a new migration, never auto-drop.
