# Plan A: the mother's app (A1 to A6)

Roadmap chunk 1 (`docs/plans/roadmap.md`), one pull request for the chunk (`DECISIONS.md` 19). Rulings:
`docs/rules/roles.md`, `docs/rules/ui.md`, `docs/rules/medicines.md`, `docs/rules/visits.md`,
`docs/rules/vaccinations.md`, `docs/rules/content.md`. Look: Option A, "Storybook & stickers" (ui.md 12).

## What was built

| Step | Screens (`apps/web/src/features/guardian/`)                                                          | API (`apps/backend/src/routes/`)                                     |
| ---- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| A1   | Join with the code, then her own password, then "Here's Ali"; sign in; home with switcher and age    | `auth.ts` (accepting a code signs in), `children.ts` `GET /children` |
| A2   | Child profile: calm amber allergy card, long-term conditions, first-foods checklist                  | `GET /children/:id`, `PUT` and `DELETE /children/:id/foods/:code`    |
| A3   | Shared visit comments, printable prescription and school report, book on WhatsApp                    | `GET /children/:id/shared-visits`, `documents.ts`                    |
| A4   | Vaccine sticker path, parent note on the next stop, "Optional · paid", report a dose given elsewhere | `GET /children/:id/vaccines`, `POST /children/:id/vaccine-reports`   |
| A5   | "Next up" on home; push on this phone and email reminders in Me, sent once a day                     | `me.ts` (`/me/due-soon`, `/me/reminders`, push), `jobs.ts`           |
| A6   | Guide by age stage, opening on the child's stage, placeholder text until the clinic writes it        | none (content in code, content.md 1)                                 |

Shared: contracts in `packages/shared/src/guardian.ts`, the food list in `packages/shared/src/foods.ts`.
Web foundation: session and refresh in `apps/web/src/api/`, Arabic and English with right to left in
`apps/web/src/i18n/`, the Option A kit in `apps/web/src/design/`, fonts from Fontsource (`DECISIONS.md` 25).

## Checked by

- `apps/backend/tests/integration/guardian-api.test.ts`: scope (only her children), select per caller (no
  doctor-only comments, drafts or replaced documents), report conflicts, foods, language.
- `apps/backend/tests/integration/guardians.test.ts`: joining with a code signs her in.
- `apps/backend/tests/integration/reminders.test.ts` and `apps/backend/tests/unit/reminders.test.ts`: settings,
  once per item and channel, retry after a failed send, nothing for guardians who did not opt in, 9:00 to 21:00
  only, no medical detail in the words.
- `apps/web/src/features/guardian/models.test.ts`: age wording, sticker path order, reportable doses, next up,
  booking link, guide stage. `apps/web/src/i18n/i18n.test.ts`: Arabic has every English key and placeholder.
- `apps/web/scripts/tokens.test.ts`: contrast of the pastel cards and the amber callout, light and dark.
- By hand on demo data at 375 px, light and dark, English and Arabic: join, sign in, wrong password, sign out,
  tick a food, report a dose, print view.

## Left out, and why

- **Reminders need Karen's settings** (push keys, SMTP, job token): until set, each channel says "not available
  yet". Push delivery could not be tried in the cloud sandbox (no push service); the send logic is tested with
  fake senders. `TODO.md`.
- **Growth tab and giraffe ruler**: waits for the doctor's growth ruling (plan D3). The bottom bar has Home,
  Vaccines, Visits, Guide and Me until then.
- **Sticker reveal and sticker book**: the path shows stickers; the reveal animation and the book come after
  the doctor's screens record real doses (plan B5).
- **Guide text**: placeholder until the clinic writes it (content.md); no medical advice is invented.
- **Richer illustrations**: simple token-coloured shapes for now; artwork can replace them without screen changes.
