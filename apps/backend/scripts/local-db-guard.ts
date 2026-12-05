// Refuses any database that is not on this machine. Seeds, migration cycles and integration tests use it.
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "postgres"]);

export function assertLocalDatabase(url: string | undefined): URL {
  if (!url) throw new Error("DATABASE_URL is not set.");
  const parsed = new URL(url);
  if (!LOCAL_HOSTS.has(parsed.hostname)) {
    throw new Error(
      `Refusing to touch a non-local database (host ${parsed.hostname}). Use a throwaway local Postgres.`,
    );
  }
  return parsed;
}
