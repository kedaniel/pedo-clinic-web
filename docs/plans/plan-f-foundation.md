# Plan F1: data model for everything ruled (except growth)

Roadmap chunk 0 (`docs/plans/roadmap.md`). Rulings: every file in `docs/rules/` except `docs/rules/growth.md`,
which is still open. ERD: `docs/database/erd.md` (generated from `apps/backend/prisma/schema.prisma`).

## Goal

One reviewed schema the next plans build on: sign-in (F3), demo data (F4), the mother's screens (A1 to A6), the
doctor's (B1 to B6) and the receptionist's (C1 to C3). The tables come first because the demo data and the
mother's screens read them before the staff screens that would write them exist (`DECISIONS.md` 18).

## Tables by migration (one concern each, each with `rollback.sql`)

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

## Left to the code (service rules, tested with their plans)

- 24-hour edit lock on comments and documents, and doctor-only to shared only (B2, B4).
- Follow-up free window from the paid visit (F5 pure rule, then B2 and C2).
- Who sees what: scope in each query (F2 permission matrix).

## Not in this plan, and why

- **Reminder tables** (send log, push subscriptions): due dates are computed from the dose rules and
  `Visit.followUpOn`; what to store depends on the push and email choices in plan A5.
- **Length and head circumference**: the growth ruling is open. Only today's weight is stored, for dosing.
- **Invitation codes for guardians, role in the session**: plan F3. `createInvite` takes a staff role for now.
- **Record retention and anonymising**: plan D2, waiting for the doctor's period.
- **Vaccine stock, photos, online booking**: backlog (`TODO.md`).

## Verified

- `pnpm --filter @pedo/backend db:cycle` on a throwaway Postgres 16: apply, roll back newest first, reapply.
- `prisma migrate diff` from the migrated database to the schema is empty.
- `apps/backend/tests/integration/clinic-schema.test.ts` proves each invariant refuses a bad row; the schema snapshot was
  refreshed and reviewed.
- `pnpm check`.

## [KAREN] steps

- Merge. Then run the production migration workflow. The `User.role` column has no default on purpose: if a user
  already exists in production the migration stops and changes nothing (we would then decide each role by hand).
