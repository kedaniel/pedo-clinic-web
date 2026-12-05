## What and why

<!-- One plan per PR. Link the plan file in docs/plans/ and the ruling in docs/rules/. -->

Plan: `docs/plans/...` · Ruling: `docs/rules/...`

## How it was verified

<!-- Commands run and their result; screenshots in light and dark at 360 px for UI changes. -->

## Definition of done

- [ ] `pnpm check` passes (format, size, docs, dead exports, encoding, lint, typecheck, build, unit tests)
- [ ] Integration tests run on a throwaway database if the backend or schema changed
- [ ] Every new route has a gate in `apps/backend/src/lib/permissions/gates.ts`; scope is in the query
- [ ] Responses use the envelope and are parsed with a shared Zod schema on the client
- [ ] Schema change: hand-reviewed migration, `rollback.sql`, `db:cycle` passed, ERD and snapshot updated
- [ ] No column that nothing reads; no real personal or medical data anywhere (public repo)
- [ ] UI: semantic tokens only, checked in light and dark at 360 px, empty/loading/pending states
- [ ] **No new dependency** (or Karen approved it here: name it and why)
- [ ] Guides updated (`CLAUDE.md`, `docs/rules/`, `DECISIONS.md`, `TODO.md` for anything deferred)
- [ ] Nothing destructive done without Karen (production DB, deploy, merge)
