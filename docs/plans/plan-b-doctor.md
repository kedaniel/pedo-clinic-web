# Plan B: the doctor's app (B1 to B6)

Roadmap chunk 2 (`docs/plans/roadmap.md`), one pull request for the chunk (`DECISIONS.md` 19). Rulings:
`docs/rules/roles.md`, `docs/rules/visits.md`, `docs/rules/medicines.md`, `docs/rules/vaccinations.md`,
`docs/rules/finance.md`, `docs/rules/ui.md` 6 (staff screens: calm and structured, strong red allergy banner).

The schema already holds every table (`DECISIONS.md` 18), so this chunk adds no migration unless a step finds a
gap. The doctor signs in with email and password (roles.md 7) and gets the staff app instead of the guardian app.

## Steps

| Step | What                                                                                                         | Rulings                   |
| ---- | ------------------------------------------------------------------------------------------------------------ | ------------------------- |
| B1   | Staff shell (top bar with branch pills, light and dark, English and Arabic). Today's queue across branches.  | roles 1, visits 1-2, ui 6 |
|      | Find a child. Child profile: red allergy banner, add and remove allergies (medicine or food), chronic        | medicines 6-8             |
|      | conditions, first foods the guardians ticked.                                                                |                           |
| B2   | Visit screen: mark new or follow-up, today's weight, comments doctor-only or shared, edit for 24 hours with  | visits 3-5, finance 1     |
|      | revisions kept, correction comments after that, share a doctor-only comment, follow-up date on a paid visit. |                           |
| B3   | Medicines list (add, edit, groups), spreadsheet import (CSV), dose suggestion from today's weight, warnings  | medicines 1-6             |
|      | over a maximum or on an allergy group match, each acknowledged and recorded.                                 |                           |
| B4   | Prescription and school report: draft, edit for 24 hours, replace after that, number and issue date, print   | visits 6-9                |
|      | on A4 with the branch letterhead in Arabic or English.                                                       |                           |
| B5   | Vaccine products and their diseases, dose rules entered in the app, a child's plan, timeline with catch-up,  | vaccinations 1-6          |
|      | override one date, record a dose given here, verify, correct or reject a guardian's report, print schedule.  |                           |
| B6   | Visit fees per type per branch, vaccine prices per branch, government-vaccine service fee, expenses and      | finance 1-6               |
|      | their categories, report of income, expenses and net per branch for a day, a month or a range.               |                           |

## Testing before the receptionist's screens exist

The receptionist opens visits (visits.md 1), which is chunk C. Until then the demo data loader also puts a few
visits in **today's queue**; running "Load demo data into a preview database" again on another day adds a fresh
queue for that day without touching anything else. The demo doctor signs in as `doctor@demo.pedo.test`.

## Inputs from the clinic

- **Vaccination schedule**: the clinic's card (uploaded 2026-12-09, kept outside the repo) gives the private
  vaccines and recommended ages but no minimum ages or gaps. Dose rules are data the doctor enters in the app
  (vaccinations.md 2), so B5 does not wait for them: the demo data uses the card's ages with placeholder minimums
  marked as such, and the doctor fills the real ones in before the clinic relies on catch-up dates.
- **Medicines list**: the import takes a CSV with fixed columns; the demo data uses invented medicines.
- **Prescription layout**: the clinic's sample sheet (uploaded 2026-12-09) shows trade name, Arabic
  instructions, a diagnosis line and the doctor's name; the print follows it with the branch letterhead.

## Checked by

- Integration (throwaway Postgres): `apps/backend/tests/integration/doctor-api.test.ts` (B1),
  `apps/backend/tests/integration/doctor-visits.test.ts` (B2),
  `apps/backend/tests/integration/doctor-medicines.test.ts` (B3),
  `apps/backend/tests/integration/doctor-documents.test.ts` (B4),
  `apps/backend/tests/integration/doctor-vaccines.test.ts` (B5) and
  `apps/backend/tests/integration/doctor-finance.test.ts` (B6). Each also checks that the receptionist and
  guardians are refused.
- Every new route is in `ROUTE_GATES`, so `apps/backend/tests/unit/permission-matrix.test.ts` covers it.
- Unit: `apps/web/src/features/staff/models.test.ts`, `apps/web/src/features/staff/vaccine-models.test.ts`,
  `apps/web/src/features/staff/finance-models.test.ts`, `apps/web/src/features/staff/routes.test.ts`,
  `apps/backend/tests/unit/days.test.ts`.
- By hand: a Playwright walk-through of each screen in English and Arabic against local demo data
  (screenshots in the project files, not in git).

## Left out, and why

- **Printed vaccine schedule with the invitation QR code** (vaccinations.md 6): needs a QR dependency (Karen's
  approval) and invitation codes from the receptionist's screens (chunk C). Moved to `TODO.md`.
- **Bill line for a dose given at a visit**: the dose is recorded in B5; the bill that charges it is opened by
  the receptionist (chunk C) using the prices from B6.
- **The receptionist's expense form and the bill she collects**: chunk C. The API already lets her record an
  expense and read the categories, and refuses her every list and total.
- **Editing an expense or renaming a visit type**: not ruled; the doctor deletes a wrong expense and records it
  again. Added if he asks.
