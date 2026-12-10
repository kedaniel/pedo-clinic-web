# Growth rulings

Status: **Ruled** (Karen, 2026-12-09; the doctor may change ruling 3 later) · Owner: Karen

## Rulings

1. The doctor records weight, length (lying down under 2 years) or height, and head circumference at visits; the
   app calculates BMI and the age at measurement.
2. **Standard: WHO.** WHO Child Growth Standards from birth to 5 years, then the WHO Growth Reference 2007 from
   5 to 19 years. Weight stops at 10 years and head circumference at 5, where the WHO data stops. The doctor's
   chart shows the 3rd, 15th, 50th, 85th and 97th percentile lines and the percentile of the last value.
3. **Guardians see curves without percentile numbers**: the healthy range (3rd to 97th) as a band, the middle
   line, and their child's points, with a plain explanation and "ask the doctor".

## Deferred (and why)

- Newborn jaundice (bilirubin) chart tool, seen in a similar app: ask the doctor.
- Corrected age for premature babies: not asked yet.

## Checked by

- `packages/shared/src/growth/growth.test.ts` (WHO medians and percentiles, the restricted z-score, age ranges)
- `apps/web/src/features/growth/growth-models.test.ts` (points, age windows, ticks)
- `apps/backend/tests/integration/growth.test.ts` (recording, who may read)
