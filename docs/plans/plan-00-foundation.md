# Plan 00: project and database foundation

Goal: the day-one checklist from the lessons guideline (section 10), with no clinic features. Clinic entities
wait for the requirements session (`grill-me`).

## Done in this plan

- Monorepo: `apps/web`, `apps/backend`, `packages/shared`, `packages/config`; pnpm + Turborepo, ESM everywhere.
- Rules in the repo: `CLAUDE.md` (root and per app), `docs/rules/`, `DECISIONS.md`, `TODO.md`, PR template.
- Hooks in `.claude/settings.json`: dangerous commands and secret printing blocked, format and lint after
  edit, cheap checks on stop. `grill-me` skill in `.claude/skills/grill-me/SKILL.md`.
- Quality gates in `pnpm check` and CI: Prettier, ESLint (no any, 400 lines, depth 3, boundary rules),
  `check:size`, `check:dead`, `check:docs`, `check:encoding`, typecheck, build, unit tests.
- Backend: envelope, `ApiError`, helpers, config, error codes in shared; auth (invite, login, refresh with
  grace rotation, logout, logout-all, password reset confirm); rate limits in Postgres; scheduler lease;
  expired-row sweep.
- Database: conventions at the top of `apps/backend/prisma/schema.prisma`; two hand-reviewed migrations
  with `rollback.sql`; conformance, ERD and snapshot tests; migration cycle script; local-only seed.
- Web: Vite + React client of the API, design tokens as data with light and dark, contrast test, a small kit
  and a catalogue page, data hooks that parse with shared Zod.

## Skipped on purpose (see `TODO.md`)

- Clinic entities, roles and screens: wait for requirements.
- Password-reset request route: needs an email transport decision.
- Playwright screenshot sweep, OpenAPI document, refactor skill, dev user switcher: added with the first
  feature that needs them.

## [KAREN] steps

- Create the Vercel projects and the free Postgres database, set env vars, and run the first deploy.
