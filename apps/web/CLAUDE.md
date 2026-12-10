# Web (`apps/web`)

Vite + React 19 single-page app. It is **only a client of the API**: no server logic here. Tailwind 4 with
design tokens as data. Read `docs/rules/` for the feature before building its screen.

## Layering

- `src/features/<feature>/` screens by feature (kebab-case); the guardian app is `src/features/guardian/`.
  `src/pages/` holds only the kit catalogue. Routes are hash routes (`src/features/guardian/routes.ts`).
- `src/design/` the kit: domain-free. It may not import `src/api/`, `src/hooks/`, features or pages (lint).
- `src/hooks/` the only data path: each hook wraps `apiGet`/`apiSend` from `src/api/client.ts` with a
  shared Zod schema from `@pedo/shared`. Pages, features and the kit may not import the client (lint).
  Query keys are hierarchical factories in `src/hooks/query-keys.ts`.
- Session: `src/api/session.ts` (refresh token in localStorage, `DECISIONS.md` 23); the client refreshes once on
  401 and retries.
- Words: `src/i18n/messages.ts` holds English and Arabic (every key in both, tested); `useLang()` gives `t`.
  `<html lang dir>` follows the language, Arabic right to left by default. Use logical classes (`ms-`, `ps-`,
  `start-`), never left or right. The kit has no words of its own: screens pass translated labels.
- A screen's model or state machine is a pure function, tested apart (`*.test.ts` beside it, run by `pnpm test`). Business rules shared with mobile go
  to `packages/shared`.
- `src/config.ts` is the only reader of `import.meta.env`. Only `VITE_*` keys reach the browser: no secrets.

## Design tokens and theming

- `src/design/tokens.json` is the source. `pnpm --filter @pedo/web tokens` writes `src/design/tokens.css`
  (also run by `build`). Tailwind's raw palette is removed: only semantic colours exist
  (`bg-surface`, `text-text-muted`, `bg-primary text-on-primary`, ...). Never hex or raw colours in components.
- Light and dark from screen one. `index.html` sets `data-theme` before paint; `src/design/theme.ts` keeps it
  in step (hand-rolled, no theme library). Check both themes on every screen.
- Two palettes: the guardians' storybook one at the top of `tokens.json`, and the staff one under `staff`
  (A-Doctor mock-up), switched on by `data-app="staff"` on the root while the staff app is open. Screens copy
  the Option A mock-ups layout for layout (`DECISIONS.md` 35, 36). After Prettier, re-run `tokens`.
- `scripts/tokens.test.ts` checks contrast (4.5:1 text, 3:1 borders and focus) in both palettes and themes and
  that `tokens.css` is fresh.
- `#/catalogue` shows every kit component state. Add each new component and state there.
- Mobile first at 360 px; touch targets at least 44 px (`min-h-11`); `min-h-dvh`, not `100vh`. Every list
  gets an empty state, every async boundary a skeleton, every action button a pending state.
