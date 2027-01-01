# Medicines, dosing and allergies rulings

Status: Ruled on 2026-12-06 (grill-me session), 9-14 added on 2026-12-12 · Owner: Karen

## Rulings

1. **No copying** from drugs.com or tiba-app.com (their terms do not allow it, and this repo is public).
2. The doctor **builds his own medicines list**: generic name, trade name, dose, dose per kg, maximum single dose,
   maximum daily dose, and medicine group. It starts from his 50 to 100 most prescribed medicines, imported once
   from a spreadsheet, and he adds more in the app.
3. The app **suggests a weight-based dose; the doctor confirms it**. Going over a maximum shows a warning he must
   acknowledge; it never blocks.
4. Age is always **calculated from the birth date**, never typed.
5. A weight-based dose uses only **the weight entered in the same visit** (Dr. Samuel, 2027-01-01, DR-76). Without one,
   no dose shows and the app asks for the weight, even if the child was weighed the day before. A fixed dose does not
   ask. This replaces the earlier rule that accepted a weight up to 30 days old.
6. **Allergies** show as a red banner on visit and prescription screens. The doctor enters the exact medicine or
   food allergen (food from a list, plus "other" for one not listed). Prescribing a medicine whose group matches
   an allergy shows a warning he must acknowledge. Guardians see allergies but cannot add them.
7. **Chronic diseases** (for example diabetes, bronchial asthma) are recorded on the profile by the doctor.
8. **First-foods checklist**: guardians tick the foods their baby has tried (for example egg, peanut, fish, cow
   milk), with the date; the doctor sees it next to the allergy banner.
9. **Medicine record** (Karen, 2026-12-12): trade name, optional Arabic name (for searching in Arabic letters),
   generic name, group, form (syrup, drops, tablet, suppository, or other), strength as numbers (mg, and ml for
   syrups and drops), default times per day, optional default duration in days, and an optional Arabic usage note.
   Drops also have drops per ml (20 unless changed).
10. **Dose rule**: the dose per kg is **per day**, divided by the times per day. Every syrup, drops, tablet and
    suppository has a dose per kg per day, a maximum single dose and a maximum daily dose. A medicine with no
    weight rule (ORS, creams, inhalers) has form "other" and a **fixed dose** written as text ("1 sachet").
11. **Rounding** of the suggested dose: syrups to 0.5 ml, drops to a whole drop, tablets to a half tablet,
    suppositories to a whole one. The maximum warnings are checked on the rounded dose. A dose that rounds to
    nothing is not suggested.
12. **CSV import** checks every row and lists each failed row with its reason in the app's language. A row with a
    missing strength or dose rule is never imported. New columns go at the end; the dose column is renamed
    `dose_per_kg_day_mg` so an old sheet written per dose cannot be imported by mistake.
13. **Inactive, never deleted**: an inactive medicine is hidden from the picker, listed under an "Inactive" filter
    and can be switched back on. Old prescriptions keep it. A medicine missing the new fields is "incomplete" and
    stays out of the picker until the doctor fills it in.
14. **Prescription lines**: a type-to-filter picker shows trade name, strength, form and group. Times per day and
    duration (a number of days, "when needed" or "until finished") start from the medicine's defaults and can be
    changed. Lines can be removed and moved up or down. The app writes the dose line (amount, times per day,
    duration) in the print language; the doctor edits the amount, times and duration, and adds extra instructions,
    which start with the usage note.
15. **Dose to confirm** (Karen, 2026-12-30, DR-77): the calculated dose is filled in and marked "to confirm". The
    prescription is not saved until the doctor taps **Confirm dose** or changes the amount.

## Deferred (and why)

- A free, openly licensed medicines list to start from: Karen is checking whether one exists.

## Out of scope

- Hard blocks on doses or allergies (the doctor's judgment wins, with a recorded acknowledgement).

## Checked by

- `packages/shared/src/rules/dose.test.ts` and `packages/shared/src/rules/age.test.ts`
- `apps/backend/tests/integration/doctor-medicines.test.ts`, `apps/backend/tests/integration/doctor-documents.test.ts`
  and `apps/backend/tests/integration/doctor-api.test.ts` (list, import, acknowledged warnings, allergies)
