# Growth rulings

Status: **Ruled** (Karen, 2026-12-09 and 2026-12-30; accepted by Dr. Samuel, 2027-01-01) · Owner: Karen

## Rulings

1. The doctor records weight, length (lying down under 2 years) or height, and head circumference at visits; the
   app calculates BMI and the age at measurement.
2. **The chart sheets Karen sent** (2026-12-30, "Charts to be followed are the one i sent not who"; DR-91),
   separately for boys and girls:
   - Birth to 24 months: length, weight and head circumference with the lines 2, 5, 10, 25, 50, 75, 90, 95 and 98
     (WHO data; the sheets draw the 2 and 98 lines at 2 standard deviations).
   - 2 to 20 years: height and weight with the lines 5, 10, 25, 50, 75, 90 and 95 (CDC 2000 data). A child's
     percentile can change at age 2 without any change in growth, because the data changes there.
   - A child over 2 opens on the second sheet, and the first stays one tap away, so every visit has its point (DR-75).
   - The doctor also sees the percentile of the last value.
3. **Guardians see curves without percentile numbers**: the healthy range (lowest to highest line of the sheet, an
   assumption noted in the requirements) as a band, the middle line, and their child's points, with a plain explanation and "ask the doctor".
4. **At the visit** (Karen, 2026-12-30, DR-73 to DR-75): saving today's weight and length shows the BMI with one
   decimal, or says which value is missing, and the chart on the same screen shows every earlier visit with today's
   point marked.

5. **Weight for length** (DR-92): a chart for the doctor from birth to 24 months. A visit with both values adds a point
   placed by length and weight, not by age; a visit missing either adds none. It is not offered after 24 months.

## Deferred (and why)

- BMI curves, and head circumference after 24 months: the sheets have neither, and Karen has not decided whether to
  hide them. Until then both stay as they were, on the WHO's data and lines (3, 15, 50, 85, 97).
- Weight for length for guardians: the requirement does not say who sees it, so only the doctor does.
- Newborn jaundice (bilirubin) chart tool, seen in a similar app: ask the doctor.
- Corrected age for premature babies: not asked yet.

## Checked by

- `packages/shared/src/growth/growth.test.ts` (each sheet's lines, values against the printed sheets, age ranges)
- `apps/web/src/features/growth/growth-models.test.ts` (points, which sheets, ticks)
- `apps/backend/tests/integration/growth.test.ts` (recording, who may read)
