// Route gates. Clinic roles are not modelled yet (docs/rules/roles.md); every gate today is public or signed-in.
// When roles arrive: pure predicates over claims here, database-backed row checks beside them, and each
// route's row in ROUTE_GATES changes with it. tests/unit/permission-matrix.test.ts checks the table.
type Gate = "public" | "signedIn";

/** Every route the API serves, with its gate. A route missing here fails the permission-matrix test. */
export const ROUTE_GATES: Record<string, Gate> = {
  "GET /health": "public",
  "POST /auth/login": "public",
  "POST /auth/refresh": "public",
  "POST /auth/logout": "public",
  "POST /auth/logout-all": "signedIn",
  "POST /auth/invites/accept": "public",
  "POST /auth/password-reset/confirm": "public",
  "GET /me": "signedIn",
};
