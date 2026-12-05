# pedo-clinic-web

Web app (and later mobile app) for a pediatric clinic. **Public repo: fake data only, no secrets.**

- Start here: `CLAUDE.md` (rules and commands), `DECISIONS.md`, `TODO.md`.
- Requirements and owner rulings: `docs/rules/`. Plans: `docs/plans/`.

```sh
pnpm install
pnpm check                       # everything CI runs
pnpm --filter @pedo/backend dev  # API on :4000 (needs apps/backend/.env, see .env.example)
pnpm --filter @pedo/web dev      # web on :5173
```
