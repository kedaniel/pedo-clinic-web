// Where demo data may go (DECISIONS.md 17, 32): a local throwaway database; a preview database when the manual
// workflow says so and the target is provably not production; or, before launch only and with Karen's typed
// confirmation, the production database while it holds no real account (checked by the loader).
import { assertLocalDatabase } from "../local-db-guard.ts";

/** Neon's pooled host is the direct host with "-pooler" after the endpoint id; compare the endpoint itself. */
function endpointOf(host: string): string {
  return host.toLowerCase().replace("-pooler.", ".");
}

/** The words Karen types in the workflow to load demo data into production before launch (DECISIONS.md 32). */
export const PRELAUNCH_CONFIRM = "load demo data before launch";

export function assertDemoTarget(env: NodeJS.ProcessEnv): URL {
  if (env.DEMO_TARGET === "production-prelaunch") {
    if (env.DEMO_CONFIRM !== PRELAUNCH_CONFIRM) throw new Error(`Refusing: type "${PRELAUNCH_CONFIRM}" to confirm.`);
    if (!env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
    return new URL(env.DATABASE_URL);
  }
  if (env.DEMO_TARGET !== "preview") return assertLocalDatabase(env.DATABASE_URL);
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
  const target = new URL(env.DATABASE_URL);
  const production = env.PRODUCTION_DATABASE_HOST;
  if (!production) throw new Error("Refusing: PRODUCTION_DATABASE_HOST is not set, so production cannot be ruled out.");
  if (endpointOf(target.hostname) === endpointOf(production)) {
    throw new Error("Refusing: the target is the production database.");
  }
  return target;
}
