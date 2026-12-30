# Vaccinations and reminders rulings

Status: Ruled on 2026-12-06 (grill-me session) · Owner: Karen

## Rulings

1. Vaccines are stored as **products** (brands) linked to the **diseases** they protect against. A combination
   product counts as a dose for each disease it covers. Each product is tagged **government programme** or
   **private**.
2. Each vaccine is entered as **rules per dose**: recommended age, minimum age, minimum gap since the previous
   dose, maximum age (after which the dose is skipped).
3. The doctor ticks which products a child will get; the app builds a **visit timeline** grouped by date, with
   the child's age at each visit. After a missed dose the app **calculates the catch-up**; the doctor can
   override any single date.
4. The clinic gives **both government-programme and private vaccines** (prices in `docs/rules/finance.md`).
5. A **guardian can record a dose given elsewhere.** It counts at once for reminders and shows as "reported by
   guardian" until the doctor verifies, corrects or rejects it.
6. Each vaccine has **parent notes in Arabic and English**. The schedule prints on A4 in either language, with
   the invitation QR code (`docs/rules/roles.md`). The receptionist prints it right after inviting a parent; the
   doctor can print it without a QR (Karen, 2026-12-10).
7. **Reminders** (vaccine due, follow-up due): an in-app "due soon" list, opt-in browser push and email, plus a
   daily receptionist list of what is due in 3 days with a one-tap WhatsApp button per guardian. The button
   opens WhatsApp on the clinic phone with the message written; she presses send.
8. Reminders carry no diagnosis or medical detail beyond the vaccine or follow-up date.
9. **Planning a child's vaccines** (Karen chose both, 2026-12-11): a ready set in one tap (all vaccines, or the
   government programme only), or a tick per vaccine; the planned doses also show as one list by date. A dose
   recorded before its scheduled day asks the doctor to confirm and shows the due date.
10. **In the visit** (Karen, 2026-12-30, DR-82 and DR-83): the visit lists the doses that are overdue, with their
    dates, and the doses due on the visit's day; a later dose stays folded under "Not due yet" and can still be given
    early (ruling 9). Below, every dose given shows newest first with its date and who recorded it; a family's report
    the doctor has not checked is marked. The history stays visible on a locked visit.

## Deferred (and why)

- Schedule content with minimum ages and gaps: the doctor enters them in the app (plan B5); the clinic card
  uploaded 2026-12-09 has recommended ages only.
- Photo of the vaccination card: needs file storage.

## Out of scope

- SMS and the paid WhatsApp Business API (zero budget).

## Checked by

- `apps/backend/tests/integration/doctor-vaccines.test.ts` (rulings 1-3 and 5: products and rules, the child's
  plan, overrides, doses given at a visit, verifying or rejecting a guardian's report)
- `apps/web/src/features/staff/vaccine-models.test.ts` (ruling 10)
- `apps/backend/tests/integration/reminders.test.ts`, `apps/backend/tests/unit/reminders.test.ts` (rulings 7-8)
- `packages/shared/src/rules/vaccines.test.ts` (per product; counting a combination dose per disease waits for
  the real schedule, plan B5)
