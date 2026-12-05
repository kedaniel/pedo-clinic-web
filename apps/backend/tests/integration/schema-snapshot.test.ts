// Snapshots the migrated database itself (tables, columns, constraints, indexes), so any drift is a visible diff.
// Update after a reviewed migration with: UPDATE_SNAPSHOT=1 pnpm test:integration
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { db, disconnectDb } from "../../src/lib/db.ts";

const SNAPSHOT = fileURLToPath(new URL("./schema-snapshot.json", import.meta.url));
after(disconnectDb);

async function describeDb(): Promise<unknown> {
  const columns = await db().$queryRaw<unknown[]>`
    SELECT table_name, column_name, data_type, datetime_precision, is_nullable, column_default
    FROM information_schema.columns WHERE table_schema = 'public' AND table_name <> '_prisma_migrations'
    ORDER BY table_name, column_name`;
  const constraints = await db().$queryRaw<unknown[]>`
    SELECT conrelid::regclass::text AS table_name, conname, pg_get_constraintdef(oid) AS definition
    FROM pg_constraint WHERE connamespace = 'public'::regnamespace ORDER BY 1, 2`;
  const indexes = await db().$queryRaw<unknown[]>`
    SELECT tablename, indexname, indexdef FROM pg_indexes
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations' ORDER BY 1, 2`;
  return JSON.parse(
    JSON.stringify({ columns, constraints, indexes }, (_k, v) => (typeof v === "bigint" ? Number(v) : v)),
  );
}

test("database schema matches the committed snapshot", async () => {
  const actual = await describeDb();
  if (process.env.UPDATE_SNAPSHOT === "1" || !existsSync(SNAPSHOT)) {
    writeFileSync(SNAPSHOT, JSON.stringify(actual, null, 2) + "\n");
  }
  assert.deepEqual(actual, JSON.parse(readFileSync(SNAPSHOT, "utf8")));
});
