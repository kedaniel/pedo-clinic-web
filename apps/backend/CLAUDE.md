# Backend (`apps/backend`)

Express 5 + Prisma 7 (driver adapter `@prisma/adapter-pg`) + Postgres. ESM, run by Node directly in dev and
tests (type stripping); `tsc` compiles to `dist/` for Vercel. Read `docs/rules/auth.md` and `docs/rules/time.md`.

## Layering

| Layer   | Where                                      | Rule                                                                                                                                       |
| ------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Route   | `src/routes/`                              | Parse (`parseOr400` with a shared Zod schema), gate, call a service or query, answer. **No transactions** (lint bans `$transaction` here). |
| Service | `src/lib/<domain>/` (e.g. `src/lib/auth/`) | Writes and transactions. Refusals are a thrown `ApiError`, which rolls the transaction back.                                               |
| Reads   | `src/lib/queries/`                         | Named selects and loaders. **Scope goes in the `where`/`select`**, and select per caller: never return a column the caller may not see.    |
| Gates   | `src/lib/permissions/gates.ts`             | Every route's gate. The permission-matrix test fails when a route has no row.                                                              |
| Config  | `src/lib/config.ts`                        | The **only** reader of `process.env` (lint enforces it). Empty env values count as unset.                                                  |

- Envelope on every path: `ok(res, data)` gives `{data}`; every failure leaves the terminal handler
  (`src/lib/http/error-handler.ts`) as `{error:{code,message}}`. A 500 never carries a stack.
- Error codes come from `packages/shared/src/errors.ts`. Never a bare string.
- Helpers: `idParam`, `notFound`, `parseOr400`, `pageOf` in `src/lib/http/helpers.ts`. Use them.
- Never write during a read path. Use an upsert or catch the unique-key error when a race is possible.
- Soft delete only where a ruling needs it, through named filters; lint bans a literal `deletedAt: null`.

## Auth (`src/lib/auth/`)

`sessions.ts` (login, refresh rotation with grace, logout, logout-all), `invites.ts`, `password-reset.ts`,
`require-auth.ts` (bearer gate, checks `sessionsValidFrom`), `sweep.ts` (expired rows). Rate limits:
`src/lib/rate-limit.ts` (Postgres counters). Background work: `src/lib/scheduler/` (lease, no cron).

## Database and migrations

- Conventions are at the top of `prisma/schema.prisma`; `tests/unit/schema-conformance.test.ts` enforces them.
- **`prisma migrate deploy` only.** Draft with `npx prisma migrate diff --from-empty|--from-migrations ... --to-schema prisma/schema.prisma --script`,
  never against a live database. Then hand-edit: one concern per migration, `BEGIN; … COMMIT;`
  (except `CREATE INDEX CONCURRENTLY`, alone in its own file), CHECKs and partial indexes added by hand and
  noted on the model as `// SQL-only <check|index> <name>: <definition>`.
- Every migration has a `rollback.sql` that ends by deleting its `_prisma_migrations` row. Prove it with
  `pnpm db:cycle` on a throwaway database.
- Additive first. A drop ships after the code that stops using the column. Say in the commit which
  environments a migration was applied to.
- After a schema change: `pnpm db:erd`, and `UPDATE_SNAPSHOT=1 pnpm test:integration` to refresh
  `tests/integration/schema-snapshot.json` (review the diff).
- Runtime uses the **pooled** URL (`DATABASE_URL`); migrations use `DIRECT_DATABASE_URL` or `DATABASE_URL_UNPOOLED`
  (the Vercel-Neon integration's name), see `prisma.config.ts`.
- Production migrations run only through `.github/workflows/migrate-production.yml`, started by Karen.

## Tests

- Unit: `pnpm test` (`tests/unit/`, no database, placeholders from `tests/unit/setup.ts`).
- Integration: `pnpm test:integration` against a throwaway **local** Postgres only (`scripts/local-db-guard.ts`
  refuses other hosts). CI runs them on demand (`.github/workflows/integration.yml`).
- Local Postgres example: `docker run -d --name pedo-pg -e POSTGRES_PASSWORD=postgres -p 55432:5432 postgres:16`.

## Deploy (not done yet: `[KAREN]`)

`vercel.json` + `api/index.js` serve the built app as one function. Set `DATABASE_URL` (pooled),
`DIRECT_DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS` in Vercel. Deploy only by merge to `main`, never
`vercel deploy` from a working tree (it uploads `.env`).
