# Roadmap: clinic features after the requirements session

Rulings: `docs/rules/` (2026-12-06). Requirements: `docs/requirements/business-requirements.md`.
Each plan gets its own file and pull request when it starts, branched from `main`, data model and roles first,
then screens. Mobile (Expo) follows the web on the same API.

| Plan | Scope                                                                                                 | Rulings                      | Waits on              |
| ---- | ----------------------------------------------------------------------------------------------------- | ---------------------------- | --------------------- |
| 01   | Roles, branches, guardians with several children, invitation codes, mobile-number sign-in             | `docs/rules/roles.md`        | nothing               |
| 02   | Child profile: name, birth date, age, sex, branch, allergies, chronic diseases, first-foods checklist | `docs/rules/medicines.md`    | 01                    |
| 03   | Visits: new or follow-up, comments with visibility and 24-hour lock, WhatsApp booking link            | `docs/rules/visits.md`       | 02                    |
| 04   | Finance: fees per type per branch, bills, discounts, expenses, doctor's report                        | `docs/rules/finance.md`      | 03                    |
| 05   | Medicines list, spreadsheet import, weight-based dose, allergy warnings                               | `docs/rules/medicines.md`    | 02, the doctor's list |
| 06   | Prescription and school report, numbering, replacement, printing in Arabic or English                 | `docs/rules/visits.md`       | 03, 05                |
| 07   | Vaccines: products, rules, timeline, catch-up, guardian entries, printed schedule with QR             | `docs/rules/vaccinations.md` | 02, schedule data     |
| 08   | Reminders: due-soon list, push, email, receptionist WhatsApp list                                     | `docs/rules/vaccinations.md` | 03, 07                |
| 09   | Education template by age stage, public website                                                       | `docs/rules/content.md`      | 01                    |
| 10   | Growth measurements and charts                                                                        | `docs/rules/growth.md`       | the doctor's ruling   |

Pure rules (age, follow-up window, dose, catch-up) live in `packages/shared` with unit tests, so mobile reuses them.
