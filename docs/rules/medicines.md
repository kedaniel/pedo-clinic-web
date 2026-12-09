# Medicines, dosing and allergies rulings

Status: Ruled on 2026-12-06 (grill-me session) · Owner: Karen

## Rulings

1. **No copying** from drugs.com or tiba-app.com (their terms do not allow it, and this repo is public).
2. The doctor **builds his own medicines list**: generic name, trade name, dose, dose per kg, maximum single dose,
   maximum daily dose, and medicine group. It starts from his 50 to 100 most prescribed medicines, imported once
   from a spreadsheet, and he adds more in the app.
3. The app **suggests a weight-based dose; the doctor confirms it**. Going over a maximum shows a warning he must
   acknowledge; it never blocks.
4. Age is always **calculated from the birth date**, never typed.
5. If the **last weight is older than 30 days**, the doctor enters today's weight before any dose is suggested.
   The app never doses from an old weight or a chart weight.
6. **Allergies** show as a red banner on visit and prescription screens. The doctor enters the exact medicine or
   food allergen (food from a list, plus "other" for one not listed). Prescribing a medicine whose group matches
   an allergy shows a warning he must acknowledge. Guardians see allergies but cannot add them.
7. **Chronic diseases** (for example diabetes, bronchial asthma) are recorded on the profile by the doctor.
8. **First-foods checklist**: guardians tick the foods their baby has tried (for example egg, peanut, fish, cow
   milk), with the date; the doctor sees it next to the allergy banner.

## Deferred (and why)

- A free, openly licensed medicines list to start from: Karen is checking whether one exists.

## Out of scope

- Hard blocks on doses or allergies (the doctor's judgment wins, with a recorded acknowledgement).

## Checked by

- `packages/shared/src/rules/dose.test.ts` and `packages/shared/src/rules/age.test.ts`
- `apps/backend/tests/integration/doctor-medicines.test.ts`, `apps/backend/tests/integration/doctor-documents.test.ts`
  and `apps/backend/tests/integration/doctor-api.test.ts` (list, import, acknowledged warnings, allergies)
