# Plan D3: growth measurements and charts

Roadmap step D3 (`docs/plans/roadmap.md`), its own pull request because Karen asked for it ahead of the rest of
chunk D. Ruling: `docs/rules/growth.md`.

One migration, `20261209170000_growth_measurements` (additive: two nullable columns on Visit with CHECKs). Karen
runs "Migrate production" after the merge.

## Steps

| Step | What                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------ |
| 1    | WHO tables in `packages/shared/src/growth/who-lms.json`, built by `scripts/build-who-growth.mjs`.      |
| 2    | Pure maths in `packages/shared/src/growth/growth.ts`: LMS at an age, z-score, percentile, curves, BMI. |
| 3    | The visit screen records weight, length or height, and head circumference in one form.                 |
| 4    | `GET /children/:id/growth` for the doctor and the child's own guardians (`growth.read`).               |
| 5    | Doctor: a Growth card on the child's page with four tabs, labelled lines and the last percentile.      |
| 6    | Guardian: a Growth screen from home with weight, length and head, curves only (ruling 3).              |
| 7    | Demo data gets lengths and head sizes a little above the WHO median.                                   |

## Checked by

- Unit: `packages/shared/src/growth/growth.test.ts`, `apps/web/src/features/growth/growth-models.test.ts`,
  `apps/web/src/features/staff/models.test.ts` (centimetres typed in Arabic digits).
- Integration: `apps/backend/tests/integration/growth.test.ts`; every new route is in `ROUTE_GATES`.
- By hand: Playwright as the demo doctor and as demo Mona, in English and Arabic.

## Left out, and why

- The giraffe height ruler from `docs/rules/ui.md` 4: the chart came first; the ruler is in `TODO.md`.
- Corrected age for premature babies and the jaundice tool: not ruled.
- A printable growth chart: not asked.
