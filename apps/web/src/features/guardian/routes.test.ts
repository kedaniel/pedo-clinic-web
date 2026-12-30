import assert from "node:assert/strict";
import { test } from "node:test";
import { hrefOf, parseRoute } from "./routes.ts";

test("known hashes parse, unknown ones fall back to home", () => {
  assert.deepEqual(parseRoute("#/vaccines"), { name: "vaccines" });
  assert.deepEqual(parseRoute("#/documents/42"), { name: "document", id: 42 });
  assert.deepEqual(parseRoute("#/documents/x"), { name: "home" });
  assert.deepEqual(parseRoute(""), { name: "home" });
  assert.deepEqual(parseRoute("#/nope"), { name: "home" });
  assert.deepEqual(parseRoute("#/join?code=1"), { name: "join" });
});

test("hrefOf round-trips", () => {
  for (const route of [{ name: "me" }, { name: "document", id: 7 }, { name: "booklet", id: "toys" }] as const) {
    assert.deepEqual(parseRoute(hrefOf(route)), route);
  }
});
