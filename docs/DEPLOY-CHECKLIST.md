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
| Domain | localhost | **`spanish2go.omegon.com.ar`** (+ `academia-sigma-virid.vercel.app`) | **`spanish2go.online`** (+ `academia-prod.vercel.app`) |

```text
Local ≠ Neon QA ≠ Neon PROD
feature/* → dev → qa → main
QA host  = spanish2go.omegon.com.ar
Prod host = spanish2go.online
```

DigitalOcean Compose remains a **future** migration path (see `docs/INFRASTRUCTURE.md`).

---

## DNS handoff (operator)

Attach domains already done in Vercel. Finish DNS, then smoke.

### QA — `spanish2go.omegon.com.ar` → project `academia`

- [x] Domain added to Vercel project `academia` (moved off `academia-prod` if previously attached).
- [ ] DNS points at Vercel (existing **A** → `76.76.21.21` is fine for the hostname).
- [ ] If Vercel asks for ownership: **TXT** on `_vercel.omegon.com.ar` =
  `vc-domain-verify=spanish2go.omegon.com.ar,a38d2fda4478d283ad7f`
  (re-check panel if the token rotates).
- [ ] Domain shows **Verified** in Vercel → TLS issued.
- [ ] Smoke: `https://spanish2go.omegon.com.ar/api/health` + login.

Fallback while verifying: `https://academia-sigma-virid.vercel.app`.

### Prod — `spanish2go.online` → project `academia-prod`

- [x] Domain added to Vercel project `academia-prod` (panel may already show Verified if DNS/apex already points at Vercel).
- [ ] Confirm apex / www DNS for **`spanish2go.online`** targets Vercel (**A** `76.76.21.21` and/or CNAME `cname.vercel-dns.com` as the panel shows).
- [ ] Smoke custom host after Neon PROD is connected (health is 500 until then).

Fallback: `https://academia-prod.vercel.app`.

Do **not** point `spanish2go.omegon.com.ar` at Prod or `spanish2go.online` at QA.

---

## Vercel QA (`academia`, branch `qa`)

Canonical URL: `https://spanish2go.omegon.com.ar`  
Fallback: `https://academia-sigma-virid.vercel.app`

### 1. Project

- [x] Root Directory **empty** (repo root).
- [x] Production Branch = **`qa`**.
- [x] Node.js 22.
- [x] Deploy uses root [`vercel.json`](../vercel.json) (services `web` + `api`).
- [x] SSO / Deployment Protection disabled (or shareable) for director access.

### 2. Neon QA

- [x] Dedicated Neon database (not Prod).
- [x] `DATABASE_URL` pooled + `DATABASE_URL_UNPOOLED` direct on Vercel Production scope.
- [x] `npm run db:deploy` with unpooled URL after schema changes.

### 3. Environment (Production scope of QA project)

- [x] `ACADEMIA_ENV=qa`
- [x] `NODE_ENV=production`
- [x] `NEXT_PUBLIC_APP_URL` / `APP_PUBLIC_URL` = `https://spanish2go.omegon.com.ar`
- [x] `CORS_ALLOWED_ORIGINS` includes QA canonical + `academia-sigma-virid.vercel.app`
- [x] `AUTH_SECRET` unique to QA
- [x] `SUPERADMIN_*` / `DIRECTOR_*` (≥12)
- [x] `LOAD_SEED_DATA=false`
- [x] Do **not** set `API_INTERNAL_URL` manually
- [ ] Optional: Resend DEV, MP/Stripe **TEST**, Meet/Zoom test, S3 QA
- [x] Omit live payment keys

### 4. Smoke

- [x] `/api/health` → `configuration: pass`, `database: pass` (2026-12-07 on `*.vercel.app`)
- [x] Login API → Director + SuperAdmin session cookie
- [ ] Smoke on `https://spanish2go.omegon.com.ar` after DNS/TXT verified
- [ ] Tell testers: materials off until `S3_*`; payments are sandbox unless configured

Webhook base (when sandbox enabled):

- `https://spanish2go.omegon.com.ar/api/finance/webhooks/mercado-pago`
- `https://spanish2go.omegon.com.ar/api/finance/webhooks/stripe`

---

## Vercel Prod (`academia-prod`, branch `main`)

Canonical URL: `https://spanish2go.online`  
Fallback: `https://academia-prod.vercel.app`

### 1. Project

- [x] New Vercel project linked to the same GitHub repo (`prj_PmTd3vuMzNcrE58eCYdnbHVgjr0j`).
- [x] Root Directory **empty**.
- [x] Production Branch = **`main`**.
- [x] Node.js 22.
- [x] Same [`vercel.json`](../vercel.json) Services.
- [x] Custom domain `spanish2go.online` attached to `academia-prod` (TLS when DNS verified).

### 2. Neon PROD

- [x] **Separate** Neon project from QA (Marketplace on `academia-prod`; project `academia-prod` / `small-bread-02246414`, `sa-east-1`).
- [x] Pooled + unpooled URLs on Vercel Production scope (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`; plus Neon Marketplace aliases).
- [x] `npm run db:deploy` against PROD unpooled (2026-12-11). `administrative_profile` initially failed (`"FinanceCurrency"` vs mapped `"finance_currency"`); PROD hotfixed + `migrate resolve --applied`; repo SQL corrected to `"finance_currency"` (#57).

### 3. Environment

- [x] `ACADEMIA_ENV=production`
- [x] `NODE_ENV=production`
- [x] `NEXT_PUBLIC_APP_URL` / `APP_PUBLIC_URL` = `https://academia-prod.vercel.app` (temporal pre-martes; martes → `https://spanish2go.online`)
- [x] `CORS_ALLOWED_ORIGINS` includes vercel.app + canónico
- [x] `AUTH_SECRET` Prod-only (never reuse QA)
- [x] Bootstrap identities (stored only in Vercel Production env / local operator note — never commit)
- [x] `LOAD_SEED_DATA=false`
- [ ] `NOTIFICATIONS_ENABLED=true` + Resend **PROD** domain/sender (operator) — see [`OPS_PENDING_OWNER.md`](./audits/environment/OPS_PENDING_OWNER.md)
- [ ] Mercado Pago + Stripe **live** + webhook secrets (operator; vars → ver [`P2_PROD_PREP.md`](./audits/environment/P2_PROD_PREP.md); **webhooks canónicos post-DNS**)
- [x] `API_PUBLIC_URL` = `https://academia-prod.vercel.app` (2026-12-18; martes → canónico)
- [x] Meet Conditions = URL manual (API Meet/Zoom opcional)
- [x] `MEMBERSHIP_LAPSE_CRON_SECRET` en Vercel `academia-prod` + GitHub secrets; `MEMBERSHIP_LAPSE_API_URL` → `https://academia-prod.vercel.app/api/membership/subscriptions/lapse-expired` (2026-12-18; martes actualizar URL canónica)

### 4. Smoke

- [x] First `main` deploy Ready on `https://academia-prod.vercel.app` (2026-12-07); `/api/health` returns 500 until Neon PROD env is connected.
- [x] `/api/health` ok on `https://academia-prod.vercel.app` after Neon + migrate + redeploy (2026-12-11): `configuration: pass`, `database: pass`
- [x] Login SuperAdmin / Director on `https://academia-prod.vercel.app` (session cookie) (2026-12-11)
- [ ] Login / health on canonical `https://spanish2go.online` — TLS/SSL still failing from some clients (`UNEXPECTED_EOF` / unknown SSL protocol); Vercel aliases the host after redeploy — finish DNS/TLS in registrar/Vercel
- [ ] (When providers live) one sandbox-free checkout rehearsal under supervision

Webhook base:

- `https://spanish2go.online/api/finance/webhooks/mercado-pago`
- `https://spanish2go.online/api/finance/webhooks/stripe`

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
