# TODO and deferred items

Each item says why it waits. Remove it when done, in the same PR.

## Waiting on Karen

- **Questions for the doctor**: growth standard (WHO or CDC), ages and whether guardians see percentiles
  (blocks plan D3); record retention period after the last visit; the newborn jaundice chart tool.
- **Vaccination schedule data** with minimum ages and minimum gaps per dose, and the products the clinic offers
  (blocks plan B5; A4 uses a fake schedule).
- **Medicines list**: Karen checks for a free, openly licensed list; otherwise the doctor's spreadsheet of his
  50 to 100 most prescribed medicines (blocks plan B3).
- **Education booklet content** by age stage (the template comes first, plan A6).
- **[KAREN] Demo data on previews**: add the repository secret `NEON_API_KEY` (Neon console, Account settings,
  API keys) and the repository variable `NEON_PROJECT_ID`, then run "Load demo data into a preview database".
- **[KAREN] Vercel and database accounts**: create the backend and web Vercel projects (Hobby) and a free
  Postgres (Neon or Prisma Postgres), set env vars, then do the week-one hello-world deploy. The shared-package
  runtime risk is handled by decision 12 in `DECISIONS.md`.
- **Email transport** for invite and password-reset links (Gmail SMTP app password needs `nodemailer`, a
  dependency to approve). Until then there is no reset-request route, and invites exist only via seed/tests.

## Deferred engineering (add with the first feature that needs it)

- Reminder send log and push subscriptions: plan A5, once the push and email choices are made.
- Length and head circumference at visits: with the growth ruling (plan D3).

- Receptionist routes for inviting guardians, reset codes and closing accounts: plan C1 (services exist in
  `apps/backend/src/lib/accounts/guardians.ts`).
- Staff invite route (a second doctor or receptionist): not ruled yet; the demo data creates staff today.
- Dev user switcher (sign in as any seed account locally; must never turn on in production).
- Playwright screenshot sweep at 360, 768 and 1280 px, light and dark, on demand in CI.
- OpenAPI document generated from the shared Zod schemas.
- Web sign-in flow: token storage, refresh with a 15 s timeout, sign out only on an explicit rejection.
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
