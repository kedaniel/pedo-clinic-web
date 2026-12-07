// Where demo data may go (DECISIONS.md 17): a local throwaway database, or a preview database when the manual
// workflow says so and the target is provably not production. Production is never touched.
import { assertLocalDatabase } from "../local-db-guard.ts";

/** Neon's pooled host is the direct host with "-pooler" after the endpoint id; compare the endpoint itself. */
function endpointOf(host: string): string {
  return host.toLowerCase().replace("-pooler.", ".");
}

export function assertDemoTarget(env: NodeJS.ProcessEnv): URL {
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
