# Roadmap: clinic features in chunks by role

Rulings: `docs/rules/` (2026-12-06). Requirements: `docs/requirements/business-requirements.md`.
Order agreed with Karen on 2026-12-07 (`DECISIONS.md` 16): one shared foundation, then the mother, the doctor
and the receptionist, so each chunk can be tested on its own. Each chunk gets one plan file and one pull request
(`DECISIONS.md` 19), branched from `main`. Each chunk ends with a test checklist Karen runs on the preview site. Mobile
(Expo) follows the web on the same API.

## 0. Shared foundation

| Plan | Scope                                                                                                                                                                                               | Rulings                     |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| F1   | Data model for everything ruled except growth (branches and settings, accounts, guardian-child links, child profile, visits, documents, medicines, vaccines, bills, expenses, reminders); ERD first | all                         |
| F2   | Roles and the permission matrix, with a permission-matrix test                                                                                                                                      | `docs/rules/roles.md`       |
| F3   | Sign-in: guardians by mobile number and password after an invitation code, staff by email; reset codes                                                                                              | `docs/rules/roles.md`       |
| F4   | Fake demo data (staff, three families, visits, documents, vaccines, unused invitation codes), loadable into a preview database by a manual workflow (`DECISIONS.md` 17)                             | none                        |
| F5   | Pure rules in `packages/shared` with unit tests: age, follow-up window, weight-based dose and limits, vaccine catch-up                                                                              | visits, medicines, vaccines |

The demo data stands in for what the receptionist and the doctor would enter, so the mother's screens can be
tested before the staff screens exist.

## A. Mother (guardian)

| Plan | Scope                                                                                                                     | Rulings                                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| A1   | Join with an invitation code, set password, Arabic or English (right to left), home with child switcher and age           | `docs/rules/roles.md`, `docs/rules/ui.md`     |
| A2   | Child profile: calm allergy card, chronic diseases, first-foods checklist                                                 | `docs/rules/medicines.md`, `docs/rules/ui.md` |
| A3   | Shared visit comments, final prescriptions and school reports, "Book appointment" WhatsApp button                         | `docs/rules/visits.md`                        |
| A4   | Vaccine timeline, parent notes, dose given elsewhere ("reported by guardian"), stickers; fake schedule until the real one | `docs/rules/vaccinations.md`                  |
| A5   | Reminders: due-soon list, opt-in browser push, email                                                                      | `docs/rules/vaccinations.md`                  |
| A6   | Education guide by age stage (template content)                                                                           | `docs/rules/content.md`                       |

## B. Doctor

| Plan | Scope                                                                                                                 | Rulings                                          |
| ---- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| B1   | Today's queue across branches, child profile editing (allergies with red banner, chronic diseases)                    | `docs/rules/roles.md`, `docs/rules/medicines.md` |
| B2   | Visits: new or follow-up, comments with visibility, 24-hour lock, correction comments                                 | `docs/rules/visits.md`                           |
| B3   | Medicines list, spreadsheet import, weight-based dose, maximum-dose and allergy warnings                              | `docs/rules/medicines.md`                        |
| B4   | Prescription and school report: numbering, lock and replacement, printing in Arabic or English                        | `docs/rules/visits.md`                           |
| B5   | Vaccine products and dose rules, catch-up and overrides, verify guardian entries, printed schedule with QR invitation | `docs/rules/vaccinations.md`                     |
| B6   | Fees and vaccine prices per branch, expenses, income/expenses/net report                                              | `docs/rules/finance.md`                          |

## C. Receptionist (admin)

| Plan | Scope                                                                                           | Rulings                      |
| ---- | ----------------------------------------------------------------------------------------------- | ---------------------------- |
| C1   | Register a child, invite each guardian, send reset codes, close a guardian account              | `docs/rules/roles.md`        |
| C2   | Check a child in (opens the visit), collect the bill with a discount and reason, daily expenses | `docs/rules/finance.md`      |
| C3   | Daily list of what is due in 3 days with a one-tap WhatsApp button per mother                   | `docs/rules/vaccinations.md` |

Chunk C ends with a full day tested from scratch with no demo data: register, invite, the mother joins, check-in,
the doctor prescribes, the bill, the reminder list.

## D. Afterwards

| Plan | Scope                                                            | Waits on                      |
| ---- | ---------------------------------------------------------------- | ----------------------------- |
| D1   | Public website (fixed content); can move earlier                 | nothing                       |
| D2   | Record retention and anonymising after a family leaves           | the doctor's retention period |
| D3   | Growth measurements and charts                                   | the doctor's ruling           |
| D4   | Mobile app (Expo) on the same API: `docs/plans/plan-m-mobile.md` | Karen's dependency approval   |

Pure rules live in `packages/shared` with unit tests, so mobile reuses them.
