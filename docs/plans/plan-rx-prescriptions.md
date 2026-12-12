# Plan RX: weight-based prescriptions

Karen's "Feature: Prescriptions" (2026-12-12), its own pull request. Ruling: `docs/rules/medicines.md` 9-14.
Section 3 of her message was cut off after "Show the"; anything it adds is built after she sends it.

One migration, `20261212120000_prescription_rules` (additive: new nullable columns on Medicine and
PrescriptionItem, two enums, CHECKs). Karen runs "Migrate production" after the merge. No new dependency.

## Steps

| Step | What                                                                                                              |
| ---- | ----------------------------------------------------------------------------------------------------------------- |
| 1    | Shared rules: dose per kg per day, rounding per form (ml, drops, half tablet, whole suppository), maxima.          |
| 2    | Shared contracts: medicine record, CSV with reason codes, prescription line with amount, times and duration.      |
| 3    | Migration and backend: new fields, inactive switch, Arabic name search, picker shows only ready active medicines. |
| 4    | Medicines page: new form fields, "Incomplete" and "Inactive" filters, switch on and off, CSV reasons in AR/EN.    |
| 5    | Visit: picker with form, defaults for times and duration, move up and down, calculation shown, written dose line. |
| 6    | Print: the dose line in the print language, then the doctor's extra instructions.                                 |
| 7    | Demo data with the new fields; unit and integration tests; screenshots Arabic first.                              |

## Checked by

- Unit: `packages/shared/src/rules/dose.test.ts`, `packages/shared/src/medicines.test.ts`,
  `packages/shared/src/rx-text.test.ts`.
- Integration: `apps/backend/tests/integration/doctor-medicines.test.ts`,
  `apps/backend/tests/integration/doctor-documents.test.ts`.

## Left out, and why

- Dropping the old per-dose column `dosePerKgMg`: additive first; the code stops reading it here and a later
  migration drops it (`TODO.md`).
- Normalising Arabic spelling in search (alef forms, taa marbuta): not asked; search matches the letters typed.
