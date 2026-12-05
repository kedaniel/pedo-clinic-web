// Enforces the conventions written at the top of prisma/schema.prisma.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { foreignKeys, leadingIndexedColumns, MIGRATIONS_DIR, readModels } from "../../scripts/schema-model.ts";

const models = readModels();
const modelNames = new Set(models.map((m) => m.name));
const migrationDirs = readdirSync(MIGRATIONS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory());
const migrationSql = migrationDirs.map((d) => readFileSync(join(MIGRATIONS_DIR, d.name, "migration.sql"), "utf8"));

test("every instant is timestamptz(3) and every day is date", () => {
  for (const m of models) {
    for (const f of m.fields.filter((x) => x.type === "DateTime")) {
      assert.match(f.attrs, /@db\.(Timestamptz\(3\)|Date)(?!\w)/, `${m.name}.${f.name}`);
    }
  }
});

test("base columns follow the model kind", () => {
  for (const m of models) {
    const has = (n: string) => m.fields.some((f) => f.name === n);
    const expected = { normal: [true, true], "append-only": [true, false], link: [false, false] }[m.kind as string];
    if (!expected) continue;
    assert.deepEqual([has("createdAt"), has("updatedAt")], expected, `${m.name} (${m.kind})`);
  }
});

test("every foreign key leads an index", () => {
  for (const m of models) {
    const indexed = leadingIndexedColumns(m);
    for (const fk of foreignKeys(m)) assert.ok(indexed.has(fk), `${m.name}.${fk} has no index`);
  }
});

test("link tables are keyed by their pair", () => {
  for (const m of models.filter((x) => x.kind === "link")) {
    assert.ok(!m.fields.some((f) => f.name === "id"), `${m.name} has a surrogate id`);
    assert.ok(
      m.blockAttrs.some((a) => a.startsWith("@@id([")),
      `${m.name} has no pair key`,
    );
  }
});

test("every email column has a lowercase CHECK noted on its model", () => {
  for (const m of models) {
    if (!m.fields.some((f) => f.name === "email")) continue;
    assert.ok(m.sqlOnly.includes(`${m.name}_email_lowercase_check`), `${m.name}.email`);
  }
});

function sqlOnlyObjectsInMigrations(): Set<string> {
  const names = new Set<string>();
  for (const sql of migrationSql) {
    for (const x of sql.matchAll(/CONSTRAINT "(\w+)" CHECK/g)) names.add(x[1]!);
    for (const x of sql.matchAll(/CREATE UNIQUE INDEX (?:CONCURRENTLY )?"(\w+)"[^;]*\bWHERE\b/g)) names.add(x[1]!);
    for (const x of sql.matchAll(/CREATE INDEX (?:CONCURRENTLY )?"(\w+)"[^;]*\bWHERE\b/g)) names.add(x[1]!);
  }
  return names;
}

test("SQL-only checks and partial indexes are noted in the schema, and every note exists in a migration", () => {
  const inMigrations = sqlOnlyObjectsInMigrations();
  const noted = new Set(models.flatMap((m) => m.sqlOnly));
  assert.deepEqual([...inMigrations].sort(), [...noted].sort());
});

test("every migration has a rollback.sql and is wrapped in a transaction", () => {
  for (const d of migrationDirs) {
    const files = readdirSync(join(MIGRATIONS_DIR, d.name));
    assert.ok(files.includes("rollback.sql"), `${d.name} has no rollback.sql`);
    const sql = readFileSync(join(MIGRATIONS_DIR, d.name, "migration.sql"), "utf8");
    if (/CONCURRENTLY/.test(sql)) continue;
    assert.match(sql, /^BEGIN;$/m, `${d.name} is not wrapped in BEGIN`);
    assert.match(sql, /^COMMIT;$/m, `${d.name} is not wrapped in COMMIT`);
  }
});

test("relations point at models that exist", () => {
  for (const m of models) {
    for (const f of m.fields.filter((x) => /@relation/.test(x.attrs))) assert.ok(modelNames.has(f.type), f.type);
  }
});
