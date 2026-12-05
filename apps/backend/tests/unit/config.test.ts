import assert from "node:assert/strict";
import { test } from "node:test";
import { parseOrigins } from "../../src/lib/config.ts";

test("CORS origins tolerate trailing slashes, quotes and spaces", () => {
  assert.deepEqual(parseOrigins(' https://web.example/ , "https://other.example",, '), [
    "https://web.example",
    "https://other.example",
  ]);
});
