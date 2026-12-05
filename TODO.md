# TODO and deferred items

Each item says why it waits. Remove it when done, in the same PR.

## Waiting on Karen

- **Requirements session** with `grill-me`, then `docs/rules/roles.md` and the first entity rulings. Blocks
  every clinic feature.
- **[KAREN] Vercel and database accounts**: create the backend and web Vercel projects (Hobby) and a free
  Postgres (Neon or Prisma Postgres), set env vars, then do the week-one hello-world deploy. Known risk to
  check on that deploy: the backend imports `@pedo/shared` as TypeScript source at runtime; if Vercel's
  function bundle does not resolve it, bundle the backend or give shared a build step.
- **Email transport** for invite and password-reset links (Gmail SMTP app password needs `nodemailer`, a
  dependency to approve). Until then there is no reset-request route, and invites exist only via seed/tests.

## Deferred engineering (add with the first feature that needs it)

- Invite-creation route, gated by a role.
- Dev user switcher (sign in as any seed account locally; must never turn on in production).
- Playwright screenshot sweep at 360, 768 and 1280 px, light and dark, on demand in CI.
- OpenAPI document generated from the shared Zod schemas.
- Web sign-in flow: token storage, refresh with a 15 s timeout, sign out only on an explicit rejection.
- `refactor` skill adapted from space-v2, and `ui-sweep` for web.
- Component tests for the web kit (needs a DOM test dependency).
- Opt-in error reporting (Sentry free tier, off until a DSN is set).

## Rejected (and why)

- **Shared database between environments or branches**: every branch and test run gets a throwaway database.
- **Cookie-only sessions**: mobile would need a second auth path.
