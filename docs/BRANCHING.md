# Branching — Academia

Definitive Git workflow for this repository.

## Branches

| Branch | Role |
| --- | --- |
| `main` | Production-ready history only. **Never commit directly.** Updated only by PR from `qa` when a validated slice is ready to promote. Deploy target: **Vercel Prod** (`academia-prod`) + Neon PROD. |
| `qa` | Hosted QA. Director validation on Vercel (`academia`) + Neon QA. Updated by PR from `dev`. |
| `dev` | Integration branch for day-to-day development. Local Compose loop. Base for `feature/*`. |
| `feature/stage-N-<slug>` | Short-lived work branches cut from `dev`. Open PRs into `dev`, not into `qa`/`main`. |

```text
feature/*  →  (PR)  →  dev  →  CI + local Compose
                              ↓
                         (PR)  →  qa  →  CI + Vercel QA + Neon QA
                              ↓
                         (PR)  →  main  →  CI + Vercel Prod + Neon PROD
```

## Rules

1. **Do not push product work to `main` or `qa`.** Use PRs: `dev` → `qa` → `main`.
2. **Do not open Stage PRs against `main` or `qa`.** Target `dev`.
3. Cut every new Stage increment from the tip of `dev`.
4. Keep `ROUTE-MAP.md`, `TODO.md`, and `docs/DECISIONS.md` in sync on every PR into `dev`.
5. Prefer one Stage (or one Stage slice) per promotion `qa` → `main`.
6. **Environments never share databases or secrets.** Local ≠ Neon QA ≠ Neon PROD.
7. Hosted tier is selected with `ACADEMIA_ENV` (`local` | `qa` | `production`) — independent of `NODE_ENV`.

## Merge gates (feature → `dev`)

Merge a PR into `dev` only when **all** of the following hold:

1. CI green (lint, typecheck, tests for touched workspaces, build).
2. New/updated tests for the slice pass locally.
3. `TODO.md` + `ROUTE-MAP.md` (+ `docs/DECISIONS.md` if a rule changed) are synchronized.
4. No secrets in the diff; no unrelated HTTP contract changes.
5. PR includes a short summary and a minimal manual smoke checklist for the slice.

Do **not** merge WIP. Prefer a follow-up branch over a half-feature on `dev`.

## Merge gates (`dev` → `qa`)

1. CI green on the PR.
2. Slice is demoable for the director (no half-broken primary flows).
3. Docs for any env/ops change are updated.
4. After merge: Vercel QA redeploys; smoke `/api/health` + login on the QA URL.

## Merge gates (`qa` → `main`)

1. Director (or operator) validated the slice on QA when the change is user-facing.
2. CI green.
3. No QA-only secrets or Neon QA URLs in the diff.
4. After merge: Vercel Prod redeploys; smoke health + login; payment/email providers only if intentionally enabled with **live** credentials.

## Historical branch (do not use)

`feature/stage-0-foundation-infrastructure` carried Stage 0–1 and the start of
Stage 2 before `dev` existed. It remains on the remote as history only.

- Do **not** open new PRs from it.
- Do **not** merge new work into it.
- Do **not** continue Stage work on it.

## Naming

```text
feature/stage-4-classes-calendar
feature/stage-4-calendar-ui
feature/stage-5-materials
```

Use the Stage number and a short kebab-case slug.

## Local setup after clone

```bash
git fetch origin
git checkout dev
git pull --ff-only origin dev
git checkout -b feature/stage-N-<slug>
```
