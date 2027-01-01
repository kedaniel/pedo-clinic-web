# TODO and deferred items

Each item says why it waits. Remove it when done, in the same PR.

## Before launch (Karen decides the day)

- **Remove the demo accounts and the switcher from the live site** (DECISIONS.md 32): set
  `DEMO_ON_LIVE_BEFORE_LAUNCH` to false in `apps/web/src/config.ts`, and empty the production database of demo
  data (a reviewed one-off step, Karen only), before any real family or staff account is created.

## Waiting on Karen

- **[KAREN] After merging the prescriptions PR**: run "Migrate production" (`20261212120000_prescription_rules`),
  then complete each existing medicine on the Medicines page (it shows "Incomplete" until then).
- **[KAREN] After merging the Release 2 bug-fix PR**: run "Load demo data into production" once. It completes the
  demo medicines loaded before 2026-12-12, which the prescription picker hides until then.
- **[KAREN] After merging the Release 2 visit PR** (part 2): run "Migrate production"
  (`20261230100000_visit_diagnosis`).
- **[KAREN] After merging the Release 2 prescriptions PR** (part 3): run "Migrate production"
  (`20261230110000_document_sent_letterhead`), then the doctor fills in "Edit the doctor's details and logos" on the
  print screen. Until then prescriptions print the clinic's name only.
- **[KAREN] After merging the Release 2 money PR** (part 5): run "Migrate production"
  (`20261230120000_follow_up_fee`), then the doctor types the follow-up fee per branch in Finances, Prices.
- **[KAREN] Colours of the prescription sheet**: confirm them; only the `paper-*` tokens change.
- **[KAREN] After merging the review-fixes PR**: run "Migrate production" (visit reason and status,
  `20261210150000_visit_reason_status`), then "Load demo data into production" (adds the Salaries category).
- **[DOCTOR] Confirm D1, D4, D6 and D17, settle N1 to N9 and answer D23 to D33**: 22 booklet pages wait for them, and
  the Medicines page waits for two unreadable words on its ORS line
  (`docs/rules/booklet-pages.md`).
- **[DOCTOR] Review the guide tips** in `apps/web/src/features/guardian/guide-tips.ts` before launch (drafts).
- **[KAREN] First real staff accounts**: add the repository secrets `SMTP_URL` and `EMAIL_FROM` (the Gmail
  sender, see `apps/backend/.env.example`), then run "Create staff account" in the Actions tab for the doctor
  and the receptionist. Each gets an email with a one-time code.

- **Questions for the doctor**: record retention period after the last visit; the newborn jaundice chart tool.
- **Vaccination schedule data**: the clinic card (2026-12-09) gives recommended ages only. The doctor enters
  minimum ages and gaps on the Vaccines screen (plan B5) before the clinic relies on catch-up dates.
- **Medicines list**: Karen checks for a free, openly licensed list; otherwise the doctor's spreadsheet of his
  50 to 100 most prescribed medicines (blocks plan B3).
- **Education booklet content** by age stage (the template comes first, plan A6).
- **[KAREN] Demo data on previews**: add the repository secret `NEON_API_KEY` (Neon console, Account settings,
  API keys) and the repository variable `NEON_PROJECT_ID`, then run "Load demo data into a preview database".
- **[KAREN] Vercel and database accounts**: create the backend and web Vercel projects (Hobby) and a free
  Postgres (Neon or Prisma Postgres), set env vars, then do the week-one hello-world deploy. The shared-package
  runtime risk is handled by decision 12 in `DECISIONS.md`.
- **[KAREN] Reminder settings** (plan A5): in the API's Vercel project set `WEB_PUSH_PUBLIC_KEY`,
  `WEB_PUSH_PRIVATE_KEY`, `WEB_PUSH_SUBJECT`, `SMTP_URL`, `EMAIL_FROM` and `JOBS_TOKEN` (see
  `apps/backend/.env.example`), redeploy; in GitHub add the secret `JOBS_TOKEN` and the variable `API_URL`.
  Until then each channel says "not available yet" and the daily workflow skips.

## Deferred engineering (add with the first feature that needs it)

- Drop the old per-dose column `Medicine.dosePerKgMg` (plan RX): no code reads it since
  `20261212120000_prescription_rules`; a later migration removes it once that one is in production.

- Emailed password-reset link for guardians who gave an email (roles.md 6): the email sender exists now
  (`apps/backend/src/lib/reminders/channels.ts`); the request route and screen are still to do.
- GitHub pauses scheduled workflows after 60 days without repository activity: if reminders stop, re-enable
  "Daily jobs" in the Actions tab.
- Sticker reveal after a vaccine (ui.md 4, E-Celebrate mock-up); the sticker book is built.
- Refresh request timeout (15 s) in `apps/web/src/api/client.ts`; today a hung refresh waits for the browser.

- Staff invite screen inside the app (a second doctor or receptionist): not ruled; the "Create staff account"
  workflow covers it today.
- Playwright screenshot sweep at 360, 768 and 1280 px, light and dark, on demand in CI.
- OpenAPI document generated from the shared Zod schemas.
- `refactor` skill adapted from space-v2, and `ui-sweep` for web.
- Component tests for the web kit (needs a DOM test dependency).
- Opt-in error reporting (Sentry free tier, off until a DSN is set).

## Product backlog (ruled out of the first release)

- Online booking into time slots; Google sign-in (linked to an invited account only); full admin scope;
  online consultations; advertising policy.
- Photo of the vaccination card and images in content (need file storage); vaccine stock; tip of the day.
- Real child photos (need file storage); milestones tracker (first smile, first steps), postponed until the
  clinic has sponsors.

## Rejected (and why)

- **Shared database between environments or branches**: every branch and test run gets a throwaway database.
- **Cookie-only sessions**: mobile would need a second auth path.
- **Copying drugs.com or tiba-app.com data**: their terms do not allow it, and the repo is public.
- **Receptionist-chosen guardian passwords**: staff would know every guardian's password.
- **SMS and the paid WhatsApp Business API**: zero budget; WhatsApp click-to-chat from the clinic phone instead.
- **Recipes, meal plans, quizzes, paid subscriptions** (seen in a similar app): outside the clinic's goal.
