# Plan P: make the app answer fast

Karen, 2026-12-15: "response time is really big, please plan it", then "plan using nextjs framework". This is a
plan only. Nothing is built until Karen answers the questions at the end. One pull request when it is built
(`DECISIONS.md` 19), branched from `main`.

Zero budget holds: every fix below is free. The only new dependency is Next.js in phase 5, listed for approval.

## What was measured (2026-12-16, from Karen's computer in Cairo)

Read-only, signed out, with Karen's yes (question 1). Neon is in **Frankfurt** (Karen, question 2).

| What                                         | Result                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------ |
| Where the API runs (`x-vercel-id`)           | `fra1::iad1`: enters Vercel in Frankfurt, then **runs in Washington (`iad1`)** |
| `GET /health`, no database, first call       | 236 ms                                                                         |
| `GET /health`, warm (8 calls)                | 174-192 ms each                                                                |
| Signed-out `GET /children-recent` (no query) | 177 ms                                                                         |
| CORS preflight `OPTIONS`                     | 176 ms, **no `Access-Control-Max-Age`**, so browsers repeat it                 |
| Web page: first byte / first paint           | 326 ms / 1.7 s on a laptop                                                     |
| Web JavaScript                               | one file, 221 kB transferred, 312 ms to download                               |

What this means: an API call that does nothing already costs about 180 ms from Cairo, because it crosses the
Atlantic. A signed-in call does the same, plus a preflight (another 180 ms), plus at least two database queries
from Washington to Frankfurt and back (roughly 90 ms each). So **one tab switch costs roughly 0.6 to 1 second
before the screen can draw**, and a screen that loads three things pays that three times in parallel. That
matches Karen's report: "navigating between tabs" is slow everywhere (question 7).

Not measured yet: signed-in calls (that needs signing in) and the database time per query. Phase 0 adds
`Server-Timing` so the next measurement shows them.

Measured in the repository:

- The web bundle is **one 729 kB JavaScript file (223 kB gzipped)**. Every role downloads every screen,
  including the doctor's medicines and finance pages on a mother's phone. Vite warns about it on every build.

## Suspects, ranked by likely impact

| #   | Cause                                                                                                                                                                                                                                                                                                                                                     | Evidence                                                                                                             | Likely cost per screen                                                  |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 1   | **Confirmed: API function in Washington, database in Frankfurt.** Neither `vercel.json` sets a region, so the API runs in Vercel's default, Washington (`iad1`). If Neon is in Frankfurt, every query crosses the Atlantic. A signed-in call makes at least two queries (the session gate in `apps/backend/src/lib/auth/require-auth.ts`, then the data). | `x-vercel-id` shows `iad1`; Neon is in Frankfurt (Karen).                                                            | 200-600 ms per call, more for screens with several queries              |
| 2   | **A CORS preflight before every signed-in call.** The client sends `content-type: application/json` and `authorization` on every GET (`apps/web/src/api/client.ts`), so the browser first sends an OPTIONS request. The API sets no `Access-Control-Max-Age`, so browsers repeat it almost every time.                                                    | `cors({ origin })` with no `maxAge` in `apps/backend/src/app.ts`.                                                    | One extra round trip Cairo to Washington per call (130-160 ms or more)  |
| 3   | **Cold starts.** The function sleeps when idle. Waking means loading Express, Prisma and its query engine, then opening a new TLS connection to Neon.                                                                                                                                                                                                     | One function serves the whole API (`apps/backend/api/index.js`). Fluid compute may or may not be on for the project. | 0.5-2 s on the first call after a quiet spell                           |
| 4   | **Neon waking from scale-to-zero.** On the free plan the database sleeps after 5 idle minutes and this cannot be turned off. A clinic with gaps between patients hits this often.                                                                                                                                                                         | Neon free plan.                                                                                                      | A few hundred ms to about 1 s on the first query after a quiet spell    |
| 5   | **The web app refetches everything on every screen.** `new QueryClient()` in `apps/web/src/main.tsx` keeps the default `staleTime` of 0, so going back to a screen, or back to the tab, reloads its data.                                                                                                                                                 | `apps/web/src/main.tsx`.                                                                                             | Every revisit pays the full API cost again                              |
| 6   | **Sign-in and token refresh run background jobs inline.** `runDueJobs()` takes a lease (a database write) on every sign-in and refresh, and the hourly sweep of expired rows runs inside the request of whoever wins it.                                                                                                                                  | `apps/backend/src/routes/auth.ts`, `apps/backend/src/lib/scheduler/jobs.ts`.                                         | One extra query per refresh (every 15 min); a slow refresh once an hour |
| 7   | **One big JavaScript file.** 223 kB gzipped to parse before the first screen, on a mid-range phone.                                                                                                                                                                                                                                                       | `pnpm --filter @pedo/web build`.                                                                                     | 0.3-1 s on first open on a phone; cached after                          |
| 8   | **Request waterfalls and heavy queries.** The guardian home loads the children, then the chosen child's data. A few loaders loop over rows in code (`apps/backend/src/lib/queries/child-directory.ts`, `apps/backend/src/lib/queries/vaccines.ts`). No N+1 was found in reading, and the data is tiny (demo size), so this ranks last until measured.     | Reading the hooks and loaders.                                                                                       | Small today; grows with real data                                       |

## Phases

### Phase 0: measure (no change to the app)

- `scripts/measure-latency.mjs` (in this PR) times the live app read-only: the first and warm `/health`, the
  preflight and its max-age, the region from `x-vercel-id`, and the bundle. `.github/workflows/measure-latency.yml`
  runs it from a GitHub runner, started by hand.
- Add a `Server-Timing` header to API answers (`app` total, `auth` the session gate), which the browser's network
  panel shows per request. The gate is one query, so `auth` is a fair reading of one database round trip.
  (A public `/health/db` was dropped: anyone could keep the free database awake with it.)
- Karen, on her phone in Cairo, opens the app and reads the times once (steps in the PR), so the numbers are
  from Egypt and not only from a US runner.
- Write the numbers into this plan. Re-rank. Drop any phase the numbers say is not worth it.

### Phase 1: put the pieces next to each other (settings, no code beyond one line)

- Run the API in Frankfurt, next to Neon: `"regions": ["fra1"]` in `apps/backend/vercel.json` (Hobby allows one
  region). Decided: Neon is already in Frankfurt, so nothing moves in the database. Expected gain: every query
  drops from about 90 ms to a few ms, and each call from Cairo from about 180 ms to about 60-80 ms.
- Check that Fluid compute is on for the API project (Vercel project settings, Functions). It lets one warm
  instance answer many requests and shortens cold starts. Free on Hobby.
- Confirm `DATABASE_URL` is the pooled (`-pooler`) Neon URL in production.

### Phase 2: fewer round trips (code, no new dependency)

- GET requests stop sending `content-type`; the API answers preflights with `Access-Control-Max-Age: 7200`, so a
  browser asks once every two hours (Chrome's ceiling) instead of every call.
- Better still, and Karen's choice: serve the API **from the web app's own domain** through a Vercel rewrite
  (`/api/*` on `pedo-clinic-web.vercel.app` to the API project). No CORS, no preflight, and a cookie would no
  longer be third-party, which phase 5 needs if it server-renders signed-in pages.
- Sign-in and refresh no longer run jobs; the hourly sweep moves to the daily GitHub workflow (`POST /jobs/run`),
  which already exists. A day's delay in deleting expired rows changes nothing for users.
- A `staleTime` of 30 to 60 seconds for most screens, and invalidation after each change (already in the hooks),
  so going back to a screen shows data at once.

### Phase 3: smaller first download (dropped 2026-12-16)

Splitting the bundle with `React.lazy` would be thrown away by the Next.js move, which splits per route by itself.
The JavaScript is downloaded once and then cached, so it does not slow tab switches. Left to phase 5.

### Phase 4: the database itself

- With `Server-Timing` from phase 0, look at the slowest five routes. Add indexes or rewrite loaders only where
  the numbers point. Each index is its own migration with a rollback (the usual rules).
- Neon waking (suspect 4) cannot be removed on the free plan. A keep-warm ping during clinic hours only is
  possible from GitHub Actions, but it spends free compute hours and GitHub's schedules can run late. Decided
  only after phase 0 shows how much it costs Karen's users. A question below.

### Phase 5: move the web app to Next.js (Karen's request; needs approval of the dependency)

What stays: the Express API, `packages/shared` and the database. The Expo app will use the same API and shared
package, so it is untouched. Next.js here is the **web client only**, with no business logic in it.

What Next.js fixes and what it does not, compared with the suspects above:

| Suspect               | Does Next.js fix it?                                                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 Regions             | No. Server rendering adds one more server between the phone and the API; it only helps if that server sits in the same region as the API and database.       |
| 2 Preflight           | Only if calls go through Next.js on the same domain. Phase 2's rewrite does the same without Next.js.                                                        |
| 3 Cold API starts     | No. Next.js on Vercel has cold starts of its own.                                                                                                            |
| 4 Neon waking         | No.                                                                                                                                                          |
| 5 Refetching          | No. Same React Query rules either way.                                                                                                                       |
| 6 Jobs inside sign-in | No (API side).                                                                                                                                               |
| 7 One big bundle      | Yes, by default (code split per route). Phase 3 gets most of it in Vite.                                                                                     |
| 8 Waterfalls          | Partly: a server component can fetch a screen's data in parallel next to the API, and send HTML with data in it. Helps the first paint of signed-in screens. |

The honest summary: Next.js mainly speeds up the **first paint** of a page. The slowness Karen sees after the
page is open comes from suspects 1 to 6, which Next.js does not touch. So the order is phases 0 to 4 first, then
Next.js on its own merits.

How the move would go, if Karen confirms after phase 0:

1. A new web-next app beside `apps/web`, Next.js App Router, same Tailwind tokens, same `apps/web/src/design/` kit, same
   hooks and React Query, every screen as a client component first. Hash routes become real paths.
2. Same-domain API through a Next.js rewrite (as in phase 2).
3. Port screen by screen, guardian first, then staff. `scripts/ui-sweep.mjs` and the unit tests prove each screen
   matches the old one, Arabic and English, light and dark.
4. Only then, server-render the screens that gain from it (guardian home, child page). That needs the refresh
   token in an httpOnly first-party cookie instead of localStorage, which changes `DECISIONS.md` 23 and the
   auth rulings: its own grill-me round before building.
5. Switch the Vercel web project to the new app; delete `apps/web`. Karen deploys.

Size: the largest chunk of work in this plan, about the same as one roadmap chunk. It also adds a Node server
to the web side (Vercel functions for the web project), which counts against the same free Hobby limits.

New dependencies for approval (phase 5 only): `next`, and with it `eslint-config-next` for lint. Vite and its
React plugin would be removed at the end. Phases 0 to 4 add none.

## Left out, and why

- **A paid tier** (Neon always-on, Vercel Pro, a CDN cache for the API): zero budget.
- **Caching API answers at Vercel's edge**: every answer is per person and medical; a shared cache risks one
  family seeing another's data. Rejected.
- **Dropping the session gate query in `requireAuth`** (trusting the 15-minute token alone): it is how
  sign-out-everywhere and closed accounts take effect at once (`docs/rules/auth.md`). Kept; phase 1 makes it
  cheap instead.
- **Moving the API into Next.js route handlers**: the Expo app needs the API on its own, and the layering rules
  live in `apps/backend`. Rejected.
- **Edge runtime for the API**: Prisma with the `pg` adapter needs Node; a rewrite for no measured gain. Deferred.

## Karen's answers (2026-12-16)

1. Timing the live site read-only: **yes**. Done from her computer; numbers above.
2. Neon region: **Frankfurt**.
3. Moving the database: not needed (it is already in Frankfurt; the API moves instead).
4. Same-domain API: **yes** (after asking the cost: free, a few lines, easy to undo).
5. Keep-warm ping: **wait for the timings** after phases 1 and 2.
6. Next.js: **after phases 0 to 2**, and she approves `next` then. She asked whether it costs more later (answer
   below).
7. Slowest: **navigating between tabs, on every screen**.

## Does Next.js cost more later?

A little, not much. What moves to Next.js is the screens, and they are plain React that ports almost as-is (as
client components at first). The design kit, hooks, words, shared contracts and the whole API do not change.
Each screen added before the move is one more screen to port, so the cost grows only with new screens, and
phases 0 to 2 add none. The phase 1 and 2 fixes are needed with Next.js too (its server would also have to sit in
Frankfurt, next to the API and database), so none of that work is thrown away. Only phase 3 would be, so it is
dropped.

## Built in this pull request

Phases 0 to 2: `Server-Timing` and `cache-control: no-store` on every answer, CORS `maxAge` 7200, the API in
`fra1`, the live website calling `/api` on its own domain (`apps/web/vercel.json`, `sameOriginApiUrl` in
`apps/web/src/preview-api.ts`), GET without `content-type`, sign-in and refresh without jobs (the daily workflow
sweeps), and a 30-second `staleTime`. Previews keep calling their own API preview directly (`DECISIONS.md` 28).

Checked on this branch's API preview from Cairo (2026-12-16): `x-vercel-id` `fra1::fra1`, warm `/health` 79-97 ms
(was 174-192 ms), `server-timing` and `no-store` present. The website preview is behind Vercel's login, so the
`/api` forward is checked on the live site.

To check after Karen merges and Vercel deploys: the same read-only timing from Cairo (`x-vercel-id` should end in
`fra1`), and that sign-in rate limits still count each visitor apart behind the `/api` forward (Vercel documents
that it passes the visitor's address on; if not, the forward is undone).

## Original questions

1. May phase 0 run the read-only timing against the live app from GitHub (GET and OPTIONS on public addresses,
   nothing signed in, nothing written)?
2. In the Neon console, which region is the production database in? (Project dashboard, shown next to the name.)
3. If Neon is not in Frankfurt: move it to Frankfurt (a new free Neon project, copy the data, change the URL in
   Vercel; you do the production steps), or move the API to Neon's region instead?
4. Serve the API from the web app's own address (`/api/...` on the web domain) to remove the preflight? It also
   makes a first-party cookie possible later.
5. Keep-warm ping for the database during clinic hours (say 9:00 to 21:00 Cairo): yes, no, or decide after
   phase 0 shows the numbers?
6. Next.js: build it after phases 0 to 4 and the new measurements (recommended), or start it at the same time?
   And do you approve `next` (and `eslint-config-next`) as new dependencies?
7. Which screens feel slowest to you, and on which device (phone or laptop, Wi-Fi or mobile data)?
