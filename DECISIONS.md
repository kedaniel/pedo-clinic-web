# Decisions

Numbered, newest last. Each says what was decided and why. Change one only with Karen's agreement, by adding
a new entry that supersedes it.

1. **Monorepo with a shared contract package** (pnpm + Turborepo; `apps/web`, `apps/backend`,
   `packages/shared`, `packages/config`). The web app and the later mobile app parse every API answer with the
   same Zod schemas the backend uses, so drift fails at the boundary. `packages/shared` has no build step.
2. **ESM everywhere, Node runs TypeScript directly** (type stripping, Node 22.18 or newer). Dev and tests need
   no compile step and no ts-node/ts-jest; `tsc` emits `dist/` for Vercel with `.ts` imports rewritten to `.js`.
   Cost: only erasable TypeScript (no `enum`, no parameter properties), enforced by `erasableSyntaxOnly`.
3. **Node's built-in test runner instead of Jest/Vitest/supertest.** Zero extra dependencies, native ESM and
   TypeScript, and `fetch` against `app.listen(0)` replaces supertest. Revisit when the web app needs
   component tests (React Testing Library and a DOM will be a dependency request).
4. **TypeScript 5.9** (not 6 or 7): `typescript-eslint` supports up to 6.0 and `check:dead` uses the compiler
   API, which TypeScript 7 (the native port) changes.
5. **Integer autoincrement ids.** A short public id is added per entity only if its id ever appears in a URL.
6. **Token auth from day one** (see `docs/rules/auth.md`), so the mobile app is not a retrofit.
   Access tokens carry an `iat_ms` claim so `sessionsValidFrom` is exact to the millisecond.
7. **Invite creates the User with no password**; accepting sets it. Who may invite waits for the roles ruling.
8. **Rate limits and background work in Postgres** (`RateLimitHit`, `SchedulerLease`): Vercel Hobby runs
   several instances and has no cron. The expired-token sweep runs hourly, triggered by sign-in and refresh.
9. **No `express-rate-limit`, `dotenv`, `morgan` or `supertest`**: a 20-line Postgres limiter, Node's
   `--env-file`, and `fetch` cover them. Fewer dependencies on a public, zero-budget repo.
10. **Web: Vite + React as a pure API client**, TanStack Query for server data, Tailwind 4 with tokens
    generated from `tokens.json` and the raw palette removed so only semantic colours exist. Hash routing
    until a router is worth a dependency. Hand-rolled theme store (no theme library).
11. **Two hand-written migrations, one concern each** (users and auth tokens; rate limit and scheduler), each
    with `rollback.sql`, proven by `db:cycle`.
12. **`packages/shared` compiles only for deploys** (supersedes "no build step" for production). Node cannot
    strip types from a package reached through `node_modules`, so the deployed backend imports
    the compiled `dist` folder of `packages/shared`. Development, tests and the web build still read the TypeScript source through the
    `source` export condition (`--conditions=source`, Vite `resolve.conditions`, TypeScript `customConditions`).
    The backend's `build` script compiles shared first. `vercel.json` sets `"framework": null` so Vercel serves
    `api/index.js` instead of auto-detecting Express.
13. **Clinic requirements ruled** (2026-12-06, `grill-me`): one ruling file per feature in `docs/rules/`, the
    order of work in `docs/plans/roadmap.md` (order superseded by 16). One doctor and one receptionist admin today, modelled as roles so
    more can be added without a rewrite.
14. **Guardians sign in with a mobile number**, staff with email (supersedes email-only sign-in for guardians).
    Mothers in Egypt rely on WhatsApp more than email; invitation and reset codes travel by WhatsApp
    click-to-chat from the clinic phone, which is free. Users therefore need a phone or an email, not always both.
15. **Warnings, not blocks, for clinical safety checks** (dose maximums, allergy matches): the doctor's judgment
    wins, and every override is recorded with who and when.
16. **Work in chunks by role** (2026-12-07, Karen): shared foundation first (data model, permissions, sign-in,
    demo data, pure rules), then the mother's screens, then the doctor's, then the receptionist's. Each chunk can
    be tested on its own, and data model and roles still come before screens. The feature-by-feature order
    (plans 01 to 10) was dropped because no role could be tested end to end until the last plan.
17. **Fake demo data may be loaded into preview databases** (2026-12-07, Karen), by a manual GitHub workflow
    only, never into production. The mother's screens come before the staff screens that would create her data,
    so preview testing needs it. Seeds still refuse any other non-local database; production stays untouched.
18. **The whole clinic schema lands in plan F1, before its screens** (2026-12-07). The mother's screens and the
    preview demo data read tables (visits, documents, vaccines) that only the later staff screens write, and one
    reviewed ERD avoids reshaping tables plan by plan. Convention 12 still holds per column: nothing is stored
    that no ruled plan reads, so reminder tables and growth measurements wait for their plans.
    Money is whole piastres in `Int` columns ending in `Piastres` (no float rounding, no `Decimal` for sums).
    Vaccine ages and gaps are whole days, so the catch-up engine never guesses month lengths. A document's
    number is its id. `User.role` is one value per person; a second role for one person is not ruled.
19. **One pull request per roadmap chunk, not per plan** (2026-12-07, Karen: "I don't want to create so many
    PRs"). The foundation (F1 to F5) is one PR, then one each for the mother, the doctor and the receptionist.
    Commits stay one concern each, so the history still reads plan by plan. Supersedes "one PR per plan".
20. **Roles live on the User row and are read on every request**, not from the token (auth.md 9). The capability
    table is shared data (`packages/shared/src/permissions.ts`) so the web and mobile apps hide what a role cannot
    do; a guardian's scope (her own children) lives in the query (`apps/backend/src/lib/permissions/scope.ts`).
21. **Guardian codes are 10 Crockford base32 characters** (50 bits), shown as XXXXX-XXXXX, stored as digests,
    typed forgivingly (case, dashes, O/0, I/L/1). Invitation codes last 7 days, reset codes 24 hours (a WhatsApp
    message may be read late). A number that belongs to staff or to a closed account cannot be invited.
22. **Demo data reaches a preview database only through Neon's API**: the workflow finds the branch
    `preview/<git branch>` that the Vercel integration creates, refuses Neon's default branch, and the script
    refuses a host equal to the default branch's. No production secret is needed to load demo data.
23. **The web app keeps the refresh token in localStorage** (plan A1). The API and the web are two Vercel
    projects on different domains, so a cookie would be third-party and blocked by phone browsers. The access
    token stays in memory for 15 minutes; one signed-in device per person and rotation with grace still hold.
    The trade-off is exposure to injected scripts, so the app loads no third-party script and no font service.
24. **Accepting an invitation or reset code signs the person in** (plan A1): the code already proves who she is,
    and asking for her mobile number straight after is one more step to get wrong.
25. **Fonts come from the Fontsource packages** `@fontsource/nunito` and `@fontsource/baloo-bhaijaan-2` (plan
    A1; Karen approved the dependencies on 2026-12-07). Only the weights and scripts in use are imported in
    `apps/web/src/main.tsx`; the files ship with the app, so no request leaves for a font service. SIL Open Font
    Licence.
26. **The language on her device wins at sign-in** and is saved on the account (plan A1), so choosing English on
    the sign-in screen is not undone by an older saved choice. Documents print in the account language by
    default (visits.md 9). The due-soon window is 7 days (`DUE_SOON_DAYS`).
27. **Push and email reminders** (plan A5; Karen approved `web-push` and `nodemailer` on 2026-12-07). A guardian
    turns each on in Me. Items due within 3 days, or overdue by up to 14 days, go out once per item and
    channel (logged in `ReminderSent`, swept after 60 days), only between 9:00 and 21:00 clinic time. A free
    scheduled GitHub workflow calls `POST /jobs/run` once a day with a shared token, because Vercel Hobby has no
    cron; reminders never run inside a sign-in request. Email is any SMTP account (`SMTP_URL`), so a Gmail app
    password costs nothing. Each channel is off until its settings exist.
28. **A branch preview of the website talks to the API preview of the same branch** (2026-12-07), found from its
    own host name (`apps/web/src/preview-api.ts`), and that API preview allows exactly that website origin by
    CORS (`previewWebOrigin` in `apps/backend/src/lib/config.ts`). One shared `VITE_API_URL` sent previews to the
    production API, which has no demo data. Vercel Authentication stays on for website previews but must be off
    for the API project, because a cross-origin request cannot carry the Vercel login.
    The preview build also learns its branch host from Vercel (`VERCEL_BRANCH_URL`, in
    `apps/web/vite.config.ts`), so a deployment's own link (not only the branch link) reaches the same API
    preview, and that API allows any website preview link of the same Vercel team.
29. **A preview API uses only `PREVIEW_DATABASE_URL`** (2026-12-08), the pooled connection string of the Neon
    preview branch that holds the fake demo data, set in Vercel for Preview. Without it a preview refuses to
    start (`databaseUrlFor` in `apps/backend/src/lib/config.ts`). The Vercel-Neon link for the API project broke
    ("Store project connection not found"), so the per-preview branch was never injected and the preview read
    the production database through `DATABASE_URL`. Relying on the integration alone made that failure silent;
    this makes it loud. All previews share the one demo branch, which is enough until the staff screens exist.
30. **A demo profile switcher for testing** (Karen, 2026-12-09, as in the earlier project): a "Switch profile
    (demo)" button signs in as the doctor, a mother, a father, a grandmother or the receptionist from the fake
    demo data. It uses the normal login with the public demo password, so the server has no back door. It shows
    only on a Vercel preview build or on localhost (`DEMO_SWITCHER` in `apps/web/src/config.ts`); a production
    build has no preview API host, so it never renders there, and production has no demo accounts anyway.
31. **The doctor's report dates income by collection and expenses by the day spent** (plan B6). Income is what
    the receptionist collected (bill lines minus the discount), so an uncollected bill counts on the day it is
    paid, not the day of the visit. A report covers at most a year so one request stays small on the free tier.
    A wrong expense is deleted by the doctor and recorded again; editing was not ruled and is not built.
32. **Demo accounts on the live site before launch** (Karen, 2026-12-09: "load the switching and the demo
    accounts to live site and before we launch it we will remove them"). This amends 17 and 30 until launch:
    the switcher shows on the live site while `DEMO_ON_LIVE_BEFORE_LAUNCH` is true, and the manual workflow
    `.github/workflows/demo-data-production.yml` loads the fake data into production after a typed confirmation.
    The loader refuses if production holds any real account, because the demo password is public and the demo
    doctor sees every child. Removing both is the first item under "Before launch" in `TODO.md`.
33. **The first staff accounts on production come from a manual workflow that emails the code** (2026-12-09).
    "Create staff account" (`.github/workflows/create-staff.yml`) creates a doctor or receptionist and emails a
    one-time invitation code to that address. The repo is public, so the workflow log must never hold a code,
    and nobody should have to paste a password anywhere. Staff codes now use the guardians' short format so
    everyone joins through the same "I have an invitation code" screen. A bill is collected only after the
    doctor marks the visit new or follow-up, because the fee depends on it, and a collected bill is final.
34. **WHO growth data is vendored as one JSON file, drawn with plain SVG** (2026-12-09). The tables come from the
    WHO's own published files (its `anthro` and `anthroplus` repositories), so no chart or growth package is
    added. The 0-5 year tables are daily; keeping every 7th day makes the file 80 KB and changes no line visibly.
    Weight and BMI use the WHO's restricted z-score beyond ±3, as the WHO software does. Percentiles are worked
    out in `packages/shared` so mobile gets the same numbers.
35. **Guardian screens follow the Option A mock-ups screen by screen** (2026-12-09). Karen saw the first build and
    said it was not the UI she chose, so home, vaccines, growth and guide now copy the E-Home, E-Vaccines,
    E-Growth and E-Guide layouts: child pills and the language switch on top instead of an app-name bar, a
    full-width butter hero, a winding sticker road with one stop per visit day, the giraffe height ruler, and the
    bottom bar Home, Vaccines, Growth, Guide, Me. Visits leave the bar for a home card and the Me screen, as in the
    mock-up. Words the clinic has not written stay out: the hero shows this month's guide topics rather than
    invented tips, and the growth summary says only whether the last weight and height sit inside the green band.
36. **Staff screens get their own palette and the A-Doctor layout** (2026-12-09). The staff side used the
    mothers' warm storybook colours, which is not what Option A shows for the doctor. `tokens.json` now holds a
    second palette under `staff` (cool grey ground, navy structure, teal for confirm actions, red only for
    allergies, small radii, the system font), switched on by `data-app="staff"` on the root element while the
    staff app is open; the contrast test checks both palettes in light and dark. The top bar became a navy
    sidebar (a top bar on phones), and the visit screen has the A-Doctor header and two columns. No font is
    added: Inter would be a new dependency, and the system font is close.
37. **The vaccine card's invitation code stays in the browser tab** (2026-12-10). Codes are stored hashed, so a
    card can only carry a code the receptionist has just created. Her guardians card keeps it in
    `sessionStorage` for that child and opens the card, which reads it from there: the code is never put in the
    URL (it would sit in the browser history) and never sent back to the server. Karen chose the receptionist as
    the one who prints, so she now reads the vaccine schedule (`vaccine.readTimeline`), without notes or money.
    One sticker per visit day, on the path and in the sticker book, so the two always show the same count.
38. **Staff screens use the mothers' look after all; light by default; language switch top right** (Karen,
    2026-12-10, replacing the staff palette of 36). She did not like the navy A-Doctor style, so the staff
    palette is gone and staff screens use the same tokens, font and pills as the mothers' app, with a white
    sidebar. The theme is light unless dark is chosen on the Me screen (the phone's dark setting no longer
    decides). The language switch is small and always at the top right, in Arabic too, on every screen.
39. **UI sweep with the machine's Playwright, not a dependency** (Karen, 2026-12-10). `scripts/ui-sweep.mjs`
    screenshots every screen per role in English and Arabic, light and dark, and measures sideways scroll, tap
    targets, contrast and console errors; the `ui-sweep` skill says how to review it. It loads the Playwright
    that cloud sessions already have, so the repo gains no package, and it is run by hand, not in CI (it needs
    the local API and demo data; screenshots never go in git). The demo switch-profile button is now a small
    round icon (Karen asked), with its name kept for screen readers.
40. **Arabic screens show Western digits (9, 3), not Arabic-Indic** (Karen, 2026-12-10). The sweep found ages
    in 9 and dates in ٩ on the same screen. Every Arabic date, time and amount now formats with
    `ar-EG-u-nu-latn`, in the app and in reminder messages, and the Arabic texts use 0-9. Typed Arabic-Indic
    digits are still accepted in inputs.
41. **One Finances section for the doctor; salaries are an expense; sign out top right** (Karen, 2026-12-10).
    "Money" is now "Finances" with Income and profit, Expenses and Prices; the doctor no longer sees a separate
    Expenses entry (the receptionist keeps hers). Income, expenses and profit are drawn as plain bars per
    branch, so no chart package. Salaries are an expense category the doctor can add, not a payroll feature;
    the demo data has one. Sign out moved from the bottom of the sidebar to the top right beside the language
    switch.
42. **Review fixes from Karen, 2026-12-10, without a redesign.** Mother: growth points carry their day and
    "Now" means measured in the last 30 days, else a calm amber nudge to book; Next up falls back to the next
    planned vaccine however far away; the demo switcher sits in the top bar so it never covers content; Arabic
    plurals through `{n:one|two|few|many|other}` in messages; guide tips are drafts from WHO and UNICEF public
    guidance that the doctor reviews before launch (her choice over waiting). Doctor: the reason is picked at
    check-in and Call in moves waiting to in room (her choice; visits.md 10, one additive migration); urgent is
    a flag on the visit type; the visit header stays on screen on tablets and laptops (on a phone it scrolls,
    so it never covers the form); "What the mother will see" previews shared notes live; Record vaccine shows
    the sticker the mother gets. No new dependency.

43. **Review round 3 from Karen, 2026-12-11** (she answered four questions first). Finish visit marks the child
    seen for the desk (`Visit.finishedAt`, one additive migration; visits.md 11) and locks nothing. The Children
    page lists today's and recent patients, then everyone A to Z by Arabic name, 50 at a time, name, age and
    branch only, for the doctor and the receptionist (two read routes rather than widening the guardian's
    `/children`). Finances: profit goes negative instead of "Loss", and a CSV download built in the browser (BOM
    for Arabic in Excel, amounts as plain numbers, leading `=+-@` defused). Vaccine plan: ready sets plus ticks
    and a by-date list. Branch colours are keyed by the branch's fixed `code` in the design tokens, so no
    database change. The kind (new or follow-up) is suggested from the free follow-up window, not saved until
    the doctor taps. A medicine on the allergy list opens a dialog that must be answered (still a confirmation,
    medicines.md 6). Dates show through one `DateField` that keeps the browser's picker. Print language moved
    to the print step; the stored language stays the family's. Mother Home: "Coming up for your family" for
    two or more children (her option C). No new dependency.
44. **Review round 4 from Karen, 2026-12-12.** Demo staff are named "Dr. Samuel" and "Eman" in the public code
    by her choice (over keeping them in Actions variables); demo children keep their first names plus a
    father's name. Loading demo data again renames old demo rows in place, only where the guardian is a
    "Demo " account, so no migration. A locked visit is read-only except view, print, correction note and
    replace document (visits.md 12). The queue response lists every branch so the branch chips always show.
    Mother Home keeps only the family card (now shown for one child too) and shows a skeleton until the
    vaccines arrive, never "nothing this week" early. Friendly sentences use the first name; Latin vaccine
    names are wrapped in Unicode isolates so Arabic lines read in the right order. No new dependency.
45. **Speed: the API runs in Frankfurt and the live website reaches it at its own `/api`** (plan P, 2026-12-16).
    Measured from Cairo, the API ran in Washington while Neon is in Frankfurt, and every signed-in call paid an
    uncached CORS preflight. Fixes need no money and no dependency: `regions: ["fra1"]`, a `/api` rewrite in
    `apps/web/vercel.json` (Karen: yes), CORS `maxAge`, no jobs inside sign-in or refresh, a 30-second `staleTime`.
    Rejected: caching API answers at the edge (personal data; answers are `no-store`), dropping the session-gate
    query, a public database health check. Next.js comes after this, with Karen's approval of `next` then.
