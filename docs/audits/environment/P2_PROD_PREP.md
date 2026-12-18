# P2 — Prep PROD (pre-DNS / pre-martes)

**Actualizado:** 2026-12-18  
**Proyecto Vercel:** `academia-prod`  
**Host actual:** `https://academia-prod.vercel.app`  
**Canónico (martes):** `https://spanish2go.online`  
**Lista Ops:** [`OPS_PENDING_OWNER.md`](./OPS_PENDING_OWNER.md)

---

## Estado auditado (2026-12-18)

| Ítem | Estado |
| --- | --- |
| `ACADEMIA_ENV=production` | Presente |
| Stripe / Mercado Pago en Vercel PROD | **Ausentes** (correcto: sin `sk_test_`) |
| `API_PUBLIC_URL` | Set → `https://academia-prod.vercel.app` (2026-12-18; martes → canónico) |
| `APP_PUBLIC_URL` / `NEXT_PUBLIC_APP_URL` | vercel.app (martes T4 → canónico) |
| MEMBERSHIP_LAPSE_* | Cableado + dry-run OK; URL canónica = T4.6 |
| Meet/Zoom API | **No requerido** — política URL manual |
| Snapshot Neon &lt;24h | **Ops** en panel (CLI sin `NEON_API_KEY` en este entorno) |

Health vercel.app: `configuration/database: pass` (sin keys PSP = OK; MANUAL ya smokeado).

---

## #12 — Vars LIVE MP/Stripe (preparar; no activar webhooks canónicos)

### Cuándo cargarlas

1. Tenés **live** keys en mano (`sk_live_…`, token MP **producción**, webhook signing secrets).  
2. **Antes o el martes**, en Vercel `academia-prod` → Production.  
3. **No** registres webhooks en dashboards hacia `spanish2go.online` mientras siga WordPress (T5 del runbook).  
4. Tras setear keys: **redeploy** Production y verificar `/api/health` → `configuration: pass`.

### Variables (Production scope)

| Variable | Valor esperado | Notas |
| --- | --- | --- |
| `STRIPE_SECRET_KEY` | `sk_live_…` | **Nunca** `sk_test_` — `ACADEMIA_ENV=production` **refuse boot** |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` (LIVE endpoint) | Obligatorio si hay `STRIPE_SECRET_KEY` |
| `MERCADOPAGO_ACCESS_TOKEN` | token **prod** (no TEST/sandbox) | Sandbox string → refuse boot |
| `MERCADOPAGO_WEBHOOK_SECRET` | secret firma LIVE | Obligatorio si hay access token |
| `API_PUBLIC_URL` | hoy vercel.app; martes canónico | Return/webhook base |
| `APP_PUBLIC_URL` | idem | Emails / deep links |

Opcional (no bloquea Conditions): `GOOGLE_MEET_*`, `ZOOM_*` — política actual = URL manual.

### Anti-patrones

- Meter `sk_test_` / sandbox MP en `academia-prod`.  
- Registrar webhooks LIVE al A Bluehost / WordPress.  
- Copiar secrets QA → PROD.

### Criterio “preparadas” (T0.4)

- Las cuatro vars PSP arriba en Vercel Production **o** explícitamente aplazadas a T5 el mismo martes (documentar).  
- Health pass tras redeploy.  
- Webhooks dashboards **aún no** apuntan al canónico (o apuntan solo a vercel.app si ensayás ahí con LIVE — preferible esperar T5).

---

## #13 — Lapse cron

**Hecho** (vercel.app + dry-run `lapsed:0`).  
**Martes T4.6:** GitHub secret `MEMBERSHIP_LAPSE_API_URL` →  
`https://spanish2go.online/api/membership/subscriptions/lapse-expired`

---

## #14 — Snapshot Neon PROD

1. Neon Console → proyecto PROD (`academia-prod` / store `small-bread-02246414`, branch primary).  
2. Crear **snapshot** / restore point (o anotar backup PITR disponible).  
3. Timestamp &lt; 24h antes del cutover DNS.  

CLI (si tenés `NEON_API_KEY`):

```bash
neonctl projects list
neonctl snapshots create --project-id <PROD_PROJECT_ID> --name "pre-dns-$(date -u +%Y%m%d)"
```

Sin API key en el entorno Dev, esto lo hace el operador en panel.

---

## #15 — Meet / Zoom

**Decisión:** URL manual OK para Conditions (D3).  
No hace falta cablear API Meet/Zoom antes del martes.

---

## Orden sugerido P2 esta semana

```text
1. Snapshot Neon (#14) — 1 clic panel
2. Reunir keys LIVE (Stripe + MP) — fuera de repo
3. Cuando keys listas: vercel env add (tabla #12) + redeploy + health
4. NO tocar DNS / webhooks canónicos hasta runbook martes
5. Resend sigue siendo P0 (paralelo; no es P2)
```
