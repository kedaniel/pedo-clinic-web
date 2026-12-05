import assert from "node:assert/strict";
import { test } from "node:test";
import { readErd, renderErd } from "../../scripts/erd.ts";

test("docs/database/erd.md matches the schema (run pnpm --filter @pedo/backend db:erd)", () => {
  assert.equal(readErd(), renderErd());
});
