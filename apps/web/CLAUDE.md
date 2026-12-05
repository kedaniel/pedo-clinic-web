# Web (`apps/web`)

Vite + React 19 single-page app. It is **only a client of the API**: no server logic here. Tailwind 4 with
design tokens as data. Read `docs/rules/` for the feature before building its screen.

## Layering

- `src/pages/` thin pages; feature code later in `src/features/<feature>/` (kebab-case).
- `src/design/` the kit: domain-free. It may not import `src/api/`, `src/hooks/`, features or pages (lint).
- `src/hooks/` the only data path: each hook wraps `apiGet`/`apiSend` from `src/api/client.ts` with a
  shared Zod schema from `@pedo/shared`. Pages, features and the kit may not import the client (lint).
  Query keys are hierarchical factories in `src/hooks/query-keys.ts`.
- A screen's model or state machine is a pure function, tested apart. Business rules shared with mobile go
  to `packages/shared`.
- `src/config.ts` is the only reader of `import.meta.env`. Only `VITE_*` keys reach the browser: no secrets.

## Design tokens and theming

- `src/design/tokens.json` is the source. `pnpm --filter @pedo/web tokens` writes `src/design/tokens.css`
  (also run by `build`). Tailwind's raw palette is removed: only semantic colours exist
  (`bg-surface`, `text-text-muted`, `bg-primary text-on-primary`, ...). Never hex or raw colours in components.
- Light and dark from screen one. `index.html` sets `data-theme` before paint; `src/design/theme.ts` keeps it
  in step (hand-rolled, no theme library). Check both themes on every screen.
- `scripts/tokens.test.ts` checks contrast (4.5:1 text, 3:1 borders and focus) in both themes and that
  `tokens.css` is fresh.
- `#/catalogue` shows every kit component state. Add each new component and state there.
- Mobile first at 360 px; touch targets at least 44 px (`min-h-11`); `min-h-dvh`, not `100vh`. Every list
  gets an empty state, every async boundary a skeleton, every action button a pending state.
