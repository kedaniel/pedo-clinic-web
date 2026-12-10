---
name: ui-sweep
description: Screenshot every screen per role in English and Arabic, light and dark, phone and laptop, then review and fix what looks wrong. Use after UI work, before a PR with screen changes, or when Karen asks for a UI sweep.
---

# UI sweep (web)

Adapted from space-v2's mobile `ui-sweep` skill for this web app. The script does the clicking and measuring;
you do the looking. A sweep is only done when every screenshot has been opened and judged.

## 1. Start the local app

Follow CLAUDE.md "Commands": a throwaway local Postgres with `pnpm --filter @pedo/backend db:seed` demo data, the
API on port 4000 and the web on port 5173. The sweep signs in through the demo switcher, so it needs the demo
accounts. Clear the sign-in rate limit before each run (`delete from "RateLimitHit"` on the local database).

## 2. Run the sweep

```sh
node scripts/ui-sweep.mjs                       # everything: 4 roles x EN/AR x light/dark (~192 shots, ~6 min)
node scripts/ui-sweep.mjs --roles=doctor --langs=ar --themes=dark   # a slice while fixing
```

- Uses the Playwright already installed on the machine; it is **not** a repo dependency (adding one needs Karen).
- Localhost only. It only navigates: never saves, submits or deletes.
- Output goes to `/tmp/ui-sweep/<time>/`: one PNG per screen and state, `results.json`, and `index.html` (a contact
  sheet). **Never commit screenshots** (fake data, but they bloat a public repo). Copy the ones worth showing
  Karen to `/mnt/project-files/screens/` instead.
- New screen? Add its route to `ROLES` in `scripts/ui-sweep.mjs` in the same PR.

## 3. What the script measures

- Sideways scrolling (page wider than the viewport). Usual cause: a `grid` whose track is blown out by an
  `overflow-x-auto` row or a file input; use `grid-cols-[minmax(0,1fr)]` and `min-w-0`.
- Tap targets under 24px (a checkbox or radio inside a `label` is measured by its label).
- Text contrast below 4.5:1 (3:1 for large text) against the first opaque background behind it.
- Console errors and failed requests (HTTP 400+), except the expected refresh on a signed-out start.

## 4. What only your eyes catch

Open every screenshot; don't sample. Look for: text cut off or overlapping, the floating demo button covering
something, Arabic that reads in the wrong order or LTR layout in RTL, mixed digit styles, wrong Arabic plurals,
empty states that look broken, dark mode surfaces that vanish, staff screens that drift from the mother's look,
red used on guardian screens (only staff allergy banners are red, `docs/rules/ui.md`), and anything that does not
match the Option A mock-ups.

## 5. Fix and report

- Fix what is clearly a bug, re-run only the affected slice, then `pnpm check`.
- Anything that is a design choice (not a bug) goes to Karen as a question, not a silent change.
- Report in plain words: what was checked (counts), what was fixed, what is left, each with a severity
  (high = broken or unreadable, medium = looks wrong, low = polish). Deferred items go in `TODO.md`.
