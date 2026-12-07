// Row scope for reads and writes on a child's data (docs/rules/roles.md 3): staff see every child, a guardian
// only the children linked to her. Put it in the query's `where`, never filter after loading.
import type { Prisma } from "../../generated/prisma/client.ts";
import type { AuthContext } from "../auth/require-auth.ts";

export function childScope(auth: AuthContext): Prisma.ChildWhereInput {
  if (auth.role === "GUARDIAN") return { guardians: { some: { guardianId: auth.userId } } };
  return {};
}
