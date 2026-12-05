# Time rulings

Status: Ruled at project setup (2026-12-05) · Owner: Karen

1. The clinic has **one time zone**, `Africa/Cairo`, set in config (`CLINIC_TIME_ZONE`). It is applied on the
   server only. Clients format what the server sends; they never decide "today", "overdue" or "which day".
2. Instants are stored as `timestamptz(3)` in UTC. The database session runs with `timezone=UTC`.
3. A calendar day (a birth date, a clinic holiday) is a `date`, not an instant.

Checked by: `apps/backend/tests/unit/schema-conformance.test.ts` (column types) and
`apps/backend/tests/integration/database.test.ts` (session time zone).
