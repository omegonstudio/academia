# S10-AUDIT-01 — Edge-case matrix (2026-12-11)

Scope: document coverage vs gaps. Fix only evidenced product bugs (see MEET-01).

| Scenario | Status | Evidence / notes |
| --- | --- | --- |
| Cancel class + remote Meet/Zoom cleanup | Covered | `classes-google-meet.test.ts`, `classes-zoom.test.ts` best-effort delete |
| Meet/Zoom create failure keeps class for retry | Covered | HTTP flags `meetCreationFailed` / `zoomCreationFailed` |
| Zoom OK + Calendar link fail → retry | Covered | `calendarSyncFailed`; **fix:** `createLinkEvent` no longer past-blocks retry |
| Duplicate provider webhook | Covered | `webhook-service` + finance webhook tests (idempotent) |
| Concurrent succeed same payment | Covered | finance domain / integration |
| Double enroll | Covered | `enrollment-service.test.ts` |
| Notification email failure isolation | Covered | `notification-publisher.test.ts` swallows send errors |
| Deactivate teacher/student cascade on future meetings | Doc only | Soft-delete user/profile; no HTTP cascade coverage — future ticket if product requires |
| Concurrent class PATCH (last-write-wins) | Doc only | No optimistic locking; acceptable for MVP |
| Meet reschedule sync on PATCH | Partial | Implemented in `classes.ts`; Zoom update tested; Meet update unit-tested |
| Orphan remote meeting if DB update fails after create | Known gap | Compensating delete deferred; retry may create a second remote event |

## Related Stage 10 tickets

- S10-MEET-01: past-check removed from `createLinkEvent` only.
- S10-MAIL-01: Resend gated by `NOTIFICATIONS_ENABLED`; production requires Resend keys + `APP_PUBLIC_URL`.
- S10-MAIL-02: `CLASS_*` + `PAYMENT_SUCCEEDED` hooks added; publisher defaults seeded.
