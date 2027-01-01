# Plan R2: Release 2, doctor and finance

Karen's requirements of 2026-12-30 (DR-71 to DR-92). Dr. Samuel answered on 2027-01-01 and changed DR-76 and DR-89;
his answers are applied here. One pull request per part, bug fixes first. For this release Karen asked for the pull
requests to be opened on top of each other (2026-12-30), so merge them in order. Only the open points in the last
column wait.

| Part | What                                                                             | Requirements                 | Waits for                                     |
| ---- | -------------------------------------------------------------------------------- | ---------------------------- | --------------------------------------------- |
| 1    | Bug fixes: Save document and the follow-up date                                  | DR-88, DR-89                 | nothing                                       |
| 2    | The visit: doctor checks in and registers, BMI, growth chart, diagnosis, history | DR-71 to DR-75, DR-80, DR-81 | nothing                                       |
| 3    | Prescriptions: dose to confirm, new print template, Send                         | DR-77 to DR-79               | the colours of the sheet                      |
| 4    | Vaccines in the visit: history, due today, overdue                               | DR-82, DR-83                 | nothing                                       |
| 5    | Money: follow-up fee, income in three lines                                      | DR-85, DR-90                 | whether a follow-up within 14 days stays free |
| 6    | Mothers' booklet in the Guide                                                    | BK-01 to BK-10               | Dr. Samuel's answers, for 23 of the 30 pages  |
| 7    | Growth curves of the chart sheets Karen sent                                     | DR-91, DR-92                 | the BMI curve, and head after 24 months       |

## Part 1: what was wrong and what changed

- **Save document** was greyed out with no reason while a line had no dose or duration. It can now always be tapped,
  and lists each missing item by line. When no medicine is ready, the form says so and links to the Medicines page
  in a new tab, so nothing typed is lost.
- **The picker** cut the list to 30 before leaving out incomplete medicines, so incomplete ones could hide ready
  ones. It now leaves them out first.
- **Demo medicines** loaded before 2026-12-12 stay incomplete; loading demo data again now completes them.
- **Follow-up date**: a native date box reports a change after every key, so typing the year saved year 0002. The
  shared `DateField` now passes a typed day on only when the person leaves the box or presses Enter; a day picked
  from the picker is still passed on at once. While typing, the browser's own box shows, because the "1 Dec 2026"
  text cannot show a half-typed date. This applies to every date box in the app.
- The follow-up date stays optional, and its label now says so (visits.md 13).
- No migration, no new dependency.

## Part 2: the visit

- The doctor registers a child (roles.md 2) and checks one in; a child already checked in today gets a note and a
  link to the visit instead of the form. Desk (bills) stays with the receptionist.
- BMI, today's point on the chart (growth.md 4), the diagnosis with corrections and the fuller history (visits.md 14).
- Migration `20261230100000_visit_diagnosis`: a nullable `Visit.diagnosis` and a new table `DiagnosisCorrection`.

## Part 3: prescriptions

- A dose is calculated only from the weight entered in the same visit (medicines.md 5, Dr. Samuel, 2027-01-01).
- The calculated dose is filled in and must be confirmed (medicines.md 15); Send (visits.md 15); the A5 sheet and the
  screen where the doctor types what prints on it (visits.md 16).
- Migration `20261230110000_document_sent_letterhead`: `Document.sentAt` (existing documents count as sent) and a
  one-row table `Letterhead`. Logos are shrunk in the browser and kept in that row, so no file storage is needed.

## Part 4: vaccines in the visit

- Overdue, due today and not due yet, then the vaccine history (vaccinations.md 10). Adding a new vaccine (DR-84) was
  already built. No migration.

## Part 5: money

- A follow-up fee per branch and income split into visit, follow-up and vaccine fees (finance.md 8 and 9). The 14-day
  rule is unchanged until Karen answers.
- Migration `20261230120000_follow_up_fee`: a nullable `Branch.followUpFeePiastres` and a bill line kind
  `FOLLOW_UP_FEE`; old follow-up lines get the new kind, no amount changes.

## Part 6: mothers' booklet

- The booklet sits in the Guide; each page is data made of a few plain parts, so a new page needs no new design. Seven
  pages have no open question and are shown; `docs/rules/booklet-pages.md` lists what the other 23 wait for. No
  migration.

## Part 7: growth curves

- The curves, lines and ages of the sheets Karen sent, and the weight-for-length chart (growth.md 2, 3 and 5). BMI and
  head after 24 months stay as they were until Karen decides. No migration, no new dependency (`DECISIONS.md` 45).

## Checked by

- `packages/shared/src/rx-text.test.ts`, `apps/backend/tests/integration/doctor-documents.test.ts` (Send, letterhead)
- `apps/web/src/design/date-field-model.test.ts`, `apps/web/src/features/staff/rx-models.test.ts`
- `apps/backend/tests/integration/doctor-medicines.test.ts` (the picker), `doctor-visits.test.ts` (follow-up rules)
- `apps/backend/tests/integration/reception.test.ts` (the doctor registers and checks in), `doctor-visits.test.ts`
  (diagnosis lock, corrections, history)
- `packages/shared/src/growth/growth.test.ts` (values against the printed sheets)
