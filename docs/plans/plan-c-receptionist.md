# Plan C: the receptionist's app (C1 to C3)

Roadmap chunk 3 (`docs/plans/roadmap.md`), one pull request for the chunk (`DECISIONS.md` 19). Rulings:
`docs/rules/roles.md` 2-8, `docs/rules/visits.md` 1-2, `docs/rules/finance.md` 1, 3-5,
`docs/rules/vaccinations.md` 7-8, `docs/rules/ui.md` 6 (staff screens).

One migration, `20261209160000_parent_phones` (additive: a new table). Karen runs "Migrate production" after
the merge. The receptionist signs in with email and
password (roles.md 7) and gets the staff app with her own sections: Desk, Children, Call list and Expenses.

## Steps

| Step | What                                                                                                     | Rulings                    |
| ---- | -------------------------------------------------------------------------------------------------------- | -------------------------- |
| C1   | Register a child (Arabic name, optional English, birth date, sex, branch, avatar and colour). On the     | roles.md 2-6, 8            |
|      | child's page: the guardians with their account state, invite or resend, a reset code, close an account.  |                            |
|      | Each code shows once with a WhatsApp button that writes the message on the clinic phone.                 |                            |
| C2   | Check a child in from the profile (branch and visit type); the desk lists today's visits and whether     | visits.md 1-2, finance 1-5 |
|      | each bill is paid. The bill: fee by the follow-up rule, a line per vaccine given, a discount with a      |                            |
|      | reason, collected once after the doctor marks the visit. Her own expenses today, with no sum.            |                            |
| C3   | Daily call list: vaccines and follow-ups due in the next 3 days, one row per guardian, child and day,    | vaccinations.md 7-8        |
|      | with a WhatsApp button and the message in the guardian's language.                                       |                            |
| +    | Both parents' numbers: after joining, a parent fills in the missing mother's or father's mobile (or "not | roles.md 9                 |
|      | available"); the receptionist calls, WhatsApps or invites from it. QR of the invitation at the desk.     | roles.md 5                 |
| +    | "Create staff account" workflow: makes a doctor or receptionist account on production and emails the     | roles.md 7, DECISIONS 33   |
|      | invitation code, so the live site can get its first real accounts.                                       |                            |

## Checked by

- Integration (throwaway Postgres): `apps/backend/tests/integration/reception.test.ts`. It covers registering,
  invite and resend, reset, close, one check-in a day, the bill waiting for the doctor's marking, a discount
  needing a reason, collecting once, her expenses without totals, and the call list (one row per guardian,
  child and day). It also checks that the doctor and guardians are refused where they should be.
- Every new route is in `ROUTE_GATES`, so `apps/backend/tests/unit/permission-matrix.test.ts` covers it.
- Unit: `apps/web/src/features/staff/reception-models.test.ts` (WhatsApp links, code messages) and
  `apps/web/src/features/staff/routes.test.ts`.
- By hand: a Playwright walk-through as the demo receptionist in English and Arabic (screenshots in the project
  files, not in git).

## Left out, and why

- **Printed vaccine schedule with the QR code** (vaccinations.md 6): needs a QR library, which needs Karen's
  approval. Moved to `TODO.md`.
- **Editing a child's details after registration**: `child.editProfile` belongs to the doctor and was not part
  of C. Added when asked.
- **Branch settings** (WhatsApp number per branch): the doctor's capability; the demo data sets them today.
