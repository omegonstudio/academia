# ENVIRONMENT_MATRIX — DEV / QA / PROD

**Fecha:** 2026-12-18 · Solo lectura  
**Leyenda de estados**

| Código | Significado |
| --- | --- |
| IV | IMPLEMENTADO Y VALIDADO (evidencia de ejecución en ese entorno) |
| INV | IMPLEMENTADO, NO VALIDADO en ese entorno |
| PAR | PARCIAL |
| FAIL | FALLANDO |
| CFG | PENDIENTE DE CONFIGURACIÓN |
| NI | NO IMPLEMENTADO |
| NA | NO APLICA |
| OOS | OUT OF SCOPE (esta etapa PROD) |
| N/E | Sin evidencia / sin acceso |

**Evidencia:** C=código · X=HTTP/DNS esta sesión · D=checklist docs · N=sin acceso

---

## 1. Infraestructura

| Funcionalidad | DEV | QA | PROD | Evidencia |
| --- | --- | --- | --- | --- |
| Host app | IV Compose | IV Vercel `academia` | PAR `academia-prod` ok; canónico FAIL | C/X/D |
| Health `/api/health` | INV local | IV `omegon.com.ar` + vercel.app | IV vercel.app; FAIL `spanish2go.online` | X |
| PostgreSQL / Neon | IV local/CI | IV DB pass | IV DB pass (vercel.app) | X/D |
| Separación DB | IV | IV (doc) | IV (doc) | D/N |
| DNS canónico | NA | IV | **FAIL** A→Bluehost WP | X |
| TLS canónico | NA | IV | FAIL (host incorrecto) | X |
| `ACADEMIA_ENV` correcto | INV | N/E (no en health) | N/E | C/N |
| Migraciones go-live 18-dic | INV en branch | **NI en deploy** (PR abierto) | **NI en deploy** | C/X |
| Backups / restore drill | PAR scripts | N/E Neon | CFG / PENDIENTE drill | C/D |
| Observabilidad / Sentry | PAR | CFG | CFG | D |

---

## 2. Auth e identidad

| Funcionalidad | DEV | QA | PROD | Evidencia |
| --- | --- | --- | --- | --- |
| Login / sesión cookie | IV tests | IV smoke D | IV vercel.app D; canónico FAIL | C/D/X |
| Logout / me | INV | INV | INV | C |
| Roles + permissions backend | IV tests | INV | INV | C |
| Password forgot/reset | IV código+tests | INV | INV | C (aud. 11-2026 obsoleta) |
| Invitaciones + resend | IV | INV | INV | C |
| AccessScope MEMBERSHIP_ONLY | IV | INV | INV | C |

---

## 3. Estudiantes / registro

| Funcionalidad | DEV | QA | PROD | Evidencia |
| --- | --- | --- | --- | --- |
| Alta staff + invite | IV | INV | INV | C |
| Reenviar invitación UI | IV | INV | INV | C |
| `/registro` público | IV en PR #31 | **FAIL 404** | **FAIL 404** | X |
| Bandeja applications | IV en PR | NI deploy | NI deploy | C/X |
| Approve/reject + invite | IV en PR | NI deploy | NI deploy | C |

---

## 4. Academia

| Funcionalidad | DEV | QA | PROD | Evidencia |
| --- | --- | --- | --- | --- |
| Cursos / grupos / enroll | IV | INV | INV | C |
| Clases CRUD | IV | INV | INV | C |
| Calendario | IV | INV | INV | C |
| Asistencia / notas | IV | INV | INV | C |
| Privadas AMP-06 | IV | INV | INV (pago CFG) | C |
| Gate meetingUrl por deuda | IV en PR #31 | NI deploy | NI deploy | C |
| Cancel clase → Charge | IV en PR | NI deploy | NI deploy | C |
| Meet/Zoom create | INV mocks | CFG | CFG | C/D |
| Meeting URL manual | IV | INV | INV | C |

---

## 5. Finanzas y pagos

| Funcionalidad | DEV | QA | PROD | Evidencia |
| --- | --- | --- | --- | --- |
| Charge / Payment ledger | IV tests | INV | INV | C |
| Auto-charge 1:1 / grupo | IV | INV | INV | C |
| Checkout alumno | IV mocks | CFG TEST | CFG LIVE | C/D |
| Mercado Pago | IV mocks | CFG | CFG + DNS | C/D/X |
| Stripe | IV mocks | CFG | CFG + DNS | C/D/X |
| Webhooks firma | IV tests | CFG | CFG | C |
| PaymentSubmission + approve | IV | INV | INV | C |
| Cancel Charge HTTP/UI | IV en PR | NI deploy | NI deploy | C |
| studentName admin | IV en PR | NI deploy | NI deploy | C |
| dueAt / overdue (FIN-P0-02) | NI | NI | NI | C |
| Conciliación / TTL booking | NI | NI | NI | C |
| Liquidaciones docentes | IV UI | INV | INV | C |
| Refunds ledger | IV | INV | INV (≠ PSP auto) | C |

---

## 6. Membresías

| Funcionalidad | DEV | QA | PROD | Evidencia |
| --- | --- | --- | --- | --- |
| Catalog + checkout | IV | INV | INV | C |
| Activate on payment | IV | INV | CFG PSP | C |
| Lapse cron | IV código | CFG secrets | CFG secrets | C/D |
| Auto-renovación | OOS | OOS | OOS | C |

---

## 7. Notificaciones

| Funcionalidad | DEV | QA | PROD | Evidencia |
| --- | --- | --- | --- | --- |
| In-app | IV | INV | INV | C |
| Resend email | PAR opcional | CFG | CFG | D |
| email-status endpoint | IV | N/E (auth) | N/E | C |

---

## 8. Marketing

| Funcionalidad | DEV | QA | PROD |
| --- | --- | --- | --- |
| Mailchimp-lite / blog / campañas | OOS para Ready PROD | OOS | **OOS** |

---

## 9. Seguridad / CI

| Funcionalidad | DEV | QA | PROD | Evidencia |
| --- | --- | --- | --- | --- |
| CI lint/type/unit/integration | IV | vía PR | vía main | C |
| Branch gate QA→main | PAR proceso | PAR | PAR | D |
| CSP | NI | NI | NI | C |
| Cross-env contamination | N/E | N/E | N/E | N |

---

## 10. Lectura rápida

| Entorno | Resumen una línea |
| --- | --- |
| **DEV** | Stack reproducible; producto amplio testeado en CI; go-live en rama feature. |
| **QA** | App+DB healthy en Vercel/dominio Omegon; **sin** registro público ni #75 hasta merge PR #31 + migrate. |
| **PROD** | App+DB healthy en `academia-prod.vercel.app`; **dominio canónico apunta a WordPress**; go-live e integraciones LIVE no listos. |
