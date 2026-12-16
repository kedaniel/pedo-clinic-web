# Auth rulings

Status: Ruled at project setup (2026-12-05) · Owner: Karen

1. Token auth from day one, for web and (later) mobile alike: a 15-minute access token (JWT, HS256, `jose`)
   and a refresh token. No cookie-only sessions.
2. Refresh tokens are 32 random bytes, stored only as a SHA-256 digest, valid 30 days. One signed-in device
   per person: issuing a token deletes the others.
3. Rotation survives a lost reply: the presented token stays valid for up to 7 days until its successor is
   used. Sign-out and every revocation end all of a person's refresh tokens.
4. `User.sessionsValidFrom`: access tokens issued before it are refused (to the millisecond). Logout-all,
   invite acceptance and password reset set it.
5. Sign-up is invite-only. Invite and reset tokens are stored as digests and are single use.
6. Passwords use bcrypt. A wrong password never burns the refresh token; rate limits never sign anyone out.
7. Login, refresh and token routes are rate limited through Postgres (shared by every serverless instance).
8. Expired token rows are swept by the lease scheduler, started once a day by the daily GitHub workflow (no cron on
   Vercel Hobby). Sign-in and refresh no longer run it, so they stay fast (plan P, 2026-12-16).
9. Roles and scopes are derived from rows, never trusted from a stored claim: the role is read from the User row on
   every request (`DECISIONS.md` 20).
10. Staff sign in with email, guardians with their mobile number in E.164 (`docs/rules/roles.md` 6-7). Guardian
    invitation and reset codes are short typed codes (`DECISIONS.md` 21). A closed account cannot sign in.

Checked by: `apps/backend/tests/unit/auth-tokens.test.ts`, `apps/backend/tests/integration/auth.test.ts`,
`apps/backend/tests/integration/guardians.test.ts`.
