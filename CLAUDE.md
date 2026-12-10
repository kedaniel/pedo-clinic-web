# Pedo Clinic: rules for every session

App for a pediatric clinic. **Web first**, mobile (Expo) later reusing the same backend and `packages/shared`.
Per-app detail: `apps/backend/CLAUDE.md`, `apps/web/CLAUDE.md`. Owner rulings: `docs/rules/`.

## Hard constraints

- **Zero budget.** Vercel Hobby, a free Postgres tier, GitHub Actions on this public repo. Never propose a paid
  service. Vercel Hobby has no cron and limited connections: use the scheduler lease and the pooled URL.
- **Public repo: fake data only.** No real patient or staff data, no secrets in git. Seeds refuse non-local
  databases. Print only the host of a database URL, never the URL.
- **Karen alone approves destructive steps**: production database, deploy, merge, and any new dependency.
- **No clinic features before requirements are clarified** with the `grill-me` skill
  (`.claude/skills/grill-me/SKILL.md`). Decide the data model and roles before screens.
- Never `prisma migrate dev`, `migrate reset` or `db push`. Hooks block them (`.claude/hooks/`).

## Commands

| Command                                                           | What                                                                                                      |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `pnpm install`                                                    | install (also runs `prisma generate`)                                                                     |
| `pnpm check`                                                      | everything CI runs: format, size, docs, dead exports, encoding, hooks, lint, typecheck, build, unit tests |
| `pnpm test:integration`                                           | backend integration tests on a **throwaway local** Postgres (`DATABASE_URL`)                              |
| `pnpm --filter @pedo/backend dev` / `pnpm --filter @pedo/web dev` | run the API (port 4000) / web (port 5173)                                                                 |
| `pnpm --filter @pedo/backend db:seed`                             | fake demo data (staff, branches, three families) into a local database                                    |
| `pnpm --filter @pedo/backend db:cycle`                            | apply, roll back and reapply every migration (local only)                                                 |
| `pnpm --filter @pedo/backend db:erd`                              | regenerate `docs/database/erd.md`                                                                         |
| `node scripts/ui-sweep.mjs`                                       | screenshot every screen per role, EN/AR, light/dark, with checks (local servers; skill `ui-sweep`)        |

After a failure, re-run only what failed; run `pnpm check` at the end of a unit of work.

## Standards

- TypeScript strict, ESM everywhere, **relative imports** (no `@/` alias), `.ts` extensions in imports
  (Node runs TypeScript directly by type stripping; only erasable syntax, so no `enum` or parameter properties).
- Prettier width 120. ESLint: no `any`, type imports, 400 lines per file, nesting depth 3 (50-line functions
  and complexity 15 are warnings).
- No dead exports (`check:dead`; exceptions in `scripts/check-dead.allow.json` with a reason).
- Paths written in guides must exist (`check:docs`). UTF-8 only, no mojibake (`check:encoding`).
- Tests use Node's built-in runner (`node --test`). Unit tests need no database and no `.env`.
- Contracts, error codes and pure business rules live in `packages/shared` so mobile gets them free. Dev and tests
  read its source (`--conditions=source`); only deploys compile it (`DECISIONS.md` 12).
- Write deferred items in `TODO.md` and decisions with their reason in `DECISIONS.md`. Saying "no" is recorded too.

## Git

- Commit author is set in repo-local git config to Karen's account `kedaniel`
  (`71507244+kedaniel@users.noreply.github.com`); Vercel Hobby only deploys commits by the project owner.
- One pull request per roadmap chunk (`DECISIONS.md` 19), branched from `main`, never stacked. Never push to `main`; never force-push.
- Conventional commits (`feat|fix|refactor|test|docs|chore|ci|perf|build|revert(scope): ...`), one concern
  each, with a body that says **why**, what was left out, and how it was verified.
- PRs follow `.github/pull_request_template.md` (definition of done).

## Where to look

| Topic                                | File                                                               |
| ------------------------------------ | ------------------------------------------------------------------ |
| Owner rulings per feature            | `docs/rules/`                                                      |
| Numbered plans                       | `docs/plans/`                                                      |
| Why things are the way they are      | `DECISIONS.md`                                                     |
| Deferred work                        | `TODO.md`                                                          |
| Schema conventions                   | top of `apps/backend/prisma/schema.prisma`, `docs/database/erd.md` |
| Backend layering, auth, migrations   | `apps/backend/CLAUDE.md`                                           |
| Web layering, design tokens, theming | `apps/web/CLAUDE.md`                                               |
| Hooks and skills                     | `.claude/settings.json`, `.claude/hooks/`, `.claude/skills/`       |
| Quality scripts                      | `scripts/`                                                         |
| CI                                   | `.github/workflows/`                                               |
