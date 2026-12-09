import assert from "node:assert/strict";
import { test } from "node:test";
import { assertDemoTarget, PRELAUNCH_CONFIRM } from "../../scripts/demo/guard.ts";

const PREVIEW = "postgresql://u:p@ep-preview-123-pooler.eu-central-1.aws.neon.tech/neondb";
const PRODUCTION_HOST = "ep-main-456.eu-central-1.aws.neon.tech";

test("demo data goes to a local database by default, and nowhere else", () => {
  assert.equal(assertDemoTarget({ DATABASE_URL: "postgresql://postgres@localhost:5432/x" }).hostname, "localhost");
  assert.throws(() => assertDemoTarget({ DATABASE_URL: PREVIEW }), /non-local/);
});

test("a preview target needs the production host to rule it out", () => {
  assert.throws(() => assertDemoTarget({ DEMO_TARGET: "preview", DATABASE_URL: PREVIEW }), /PRODUCTION_DATABASE_HOST/);
  const ok = assertDemoTarget({
    DEMO_TARGET: "preview",
    DATABASE_URL: PREVIEW,
    PRODUCTION_DATABASE_HOST: PRODUCTION_HOST,
  });
  assert.equal(ok.hostname, "ep-preview-123-pooler.eu-central-1.aws.neon.tech");
});

test("the production database is refused, pooled or direct", () => {
  const production = "postgresql://u:p@ep-main-456-pooler.eu-central-1.aws.neon.tech/neondb";
  const env = { DEMO_TARGET: "preview", DATABASE_URL: production, PRODUCTION_DATABASE_HOST: PRODUCTION_HOST };
  assert.throws(() => assertDemoTarget(env), /production/);
});

test("production before launch needs the typed confirmation", () => {
  const production = "postgresql://u:p@ep-main-456.eu-central-1.aws.neon.tech/neondb";
  assert.throws(() => assertDemoTarget({ DEMO_TARGET: "production-prelaunch", DATABASE_URL: production }), /confirm/);
  const env = { DEMO_TARGET: "production-prelaunch", DATABASE_URL: production, DEMO_CONFIRM: PRELAUNCH_CONFIRM };
  assert.equal(assertDemoTarget(env).hostname, "ep-main-456.eu-central-1.aws.neon.tech");
});
