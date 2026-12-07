# Plan F: shared foundation (F1 to F5)

Roadmap chunk 0 (`docs/plans/roadmap.md`), one pull request for the chunk (`DECISIONS.md` 19). Rulings: every file in `docs/rules/` except `docs/rules/growth.md`,
which is still open. ERD: `docs/database/erd.md` (generated from `apps/backend/prisma/schema.prisma`).

## F1 Data model

### Goal

One reviewed schema the next plans build on: sign-in (F3), demo data (F4), the mother's screens (A1 to A6), the
doctor's (B1 to B6) and the receptionist's (C1 to C3). The tables come first because the demo data and the
mother's screens read them before the staff screens that would write them exist (`DECISIONS.md` 18).

### Tables by migration (one concern each, each with `rollback.sql`)

| Migration               | Tables                                                                                                              | Rulings                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `accounts_and_branches` | `User` gains role, phone, language, closedAt; email optional. `Branch`                                              | roles 1-8, visits 1-2 and 8, finance 3   |
| `medicines`             | `MedicineGroup`, `Medicine`                                                                                         | medicines 2-3                            |
| `child_profile`         | `Child`, `GuardianChild`, `Allergy`, `ChronicCondition`, `FoodTried`                                                | roles 3-4, medicines 6-8, ui 2           |
| `visits_and_documents`  | `VisitType`, `Visit`, `VisitComment`, `VisitCommentRevision`, `Document`, `PrescriptionItem`                        | visits 3-9, medicines 3 and 5, finance 1 |
| `vaccines`              | `Disease`, `VaccineProduct`, `ProductDisease`, `DoseRule`, `ChildVaccinePlan`, `VaccineDose`, `VaccineDateOverride` | vaccinations 1-6                         |
| `finance`               | `VisitFee`, `VaccinePrice`, `Bill`, `BillLine`, `ExpenseCategory`, `Expense`                                        | finance 1-6                              |

Invariants in the database (CHECKs and one partial unique index, noted on each model): guardians sign in by
phone and staff by email; phones are E.164; an allergy is a medicine or exactly one food; only a school report
has report text; dose-rule ages are ordered; a clinic dose is verified and tied to its visit; one live (not
rejected) record per child, product and dose; a discount needs a reason; a vaccine bill line names its dose;
no negative money.

### Left to the code (service rules, tested with their plans)

- 24-hour edit lock on comments and documents, and doctor-only to shared only (B2, B4).
- Follow-up free window from the paid visit (F5 pure rule, then B2 and C2).
- Who sees what: scope in each query (F2 permission matrix).

### Not in F1, and why

- **Reminder tables** (send log, push subscriptions): due dates are computed from the dose rules and
  `Visit.followUpOn`; what to store depends on the push and email choices in plan A5.
- **Length and head circumference**: the growth ruling is open. Only today's weight is stored, for dosing.
- **Record retention and anonymising**: plan D2, waiting for the doctor's period.
- **Vaccine stock, photos, online booking**: backlog (`TODO.md`).

## F2 Roles and permissions

- Capability table in `packages/shared/src/permissions.ts`, shared with the web and mobile apps. Pinned row by
  row in `apps/backend/tests/unit/permission-matrix.test.ts`, with the receptionist's exclusions (no clinical notes,
  no totals, no prices) checked on their own.
- The role is read from the User row on every request (`DECISIONS.md` 20). `requireCapability` gates a route (401
  or 403); `childScope` puts a guardian's own-children scope in the query's `where`.
- No clinic route exists yet, so `ROUTE_GATES` is unchanged; each chunk adds its routes with their capability.

## F3 Sign-in

- One sign-in field: an email (staff) or a mobile number, normalised to E.164 (guardians). Closed accounts are
  refused at sign-in and on every request.
- Guardian invitation: `inviteGuardian` links the child, creates the account if needed, and returns a 10-character
  code (7 days, single use, resend replaces it). A guardian who already joined gets the new child with no code.
- Reset: `createGuardianResetCode` (24 hours) for the receptionist to send by WhatsApp; staff keep the emailed
  link once an email transport is approved. `closeGuardian` ends access at once.
- The receptionist's routes for these come with plan C1.

## F4 Demo data

- `pnpm --filter @pedo/backend db:seed` loads staff, three branches with prices, three medicines, a fake vaccine
  schedule, and three families (seven guardians, four children, visits, comments, a prescription, a school report,
  allergies, verified and guardian-reported doses, bills, expenses) dated relative to today. Two guardians have
  not joined, so their invitation codes are printed.
- `.github/workflows/demo-data-preview.yml` loads it into the Neon preview branch of a git branch, never the
  default branch (`DECISIONS.md` 22). Unit test: `apps/backend/tests/unit/demo-guard.test.ts`.

## F5 Pure rules (`packages/shared/src/rules/`)

- Calendar-day arithmetic and the clinic's today in its time zone; age in years, months and days.
- Free follow-up window: day 14 after the paid visit is still free (assumed; "within 2 weeks").
- Weight-based dose: needs a weight from the last 30 days, rounds to 0.1 mg, warns over the single or daily
  maximum, and matches allergies by medicine or group.
- Vaccine timeline per product: given, due (within the reminder window), overdue, upcoming or skipped past the
  maximum age; a late or missed dose moves the later ones so each minimum gap holds; the doctor's override wins.
  Counting a combination product per disease waits for the real schedule (plan B5).

## Verified

- `pnpm --filter @pedo/backend db:cycle` on a throwaway Postgres 16: apply, roll back newest first, reapply.
- `prisma migrate diff` from the migrated database to the schema is empty.
- `apps/backend/tests/integration/clinic-schema.test.ts` proves each invariant refuses a bad row; the schema snapshot was
  refreshed and reviewed.
- Unit tests for every rule, the codes and phone numbers, the permission matrix and the demo guard; integration
  tests for guardian invitation, sign-in, reset, closing and scope; demo data loaded twice locally (the second run
  loads nothing).
- `pnpm check`.

## [KAREN] steps

- Merge. Then run the production migration workflow. The `User.role` column has no default on purpose: if a user
  already exists in production the migration stops and changes nothing (we would then decide each role by hand).
- For demo data on previews: add the secret `NEON_API_KEY` and the variable `NEON_PROJECT_ID`, then run "Load demo
  data into a preview database" with the branch name.
