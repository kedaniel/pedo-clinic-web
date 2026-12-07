import assert from "node:assert/strict";
import { test } from "node:test";
import { parseOrigins, previewWebOrigin } from "../../src/lib/config.ts";

test("CORS origins tolerate trailing slashes, quotes and spaces", () => {
  assert.deepEqual(parseOrigins(' https://web.example/ , "https://other.example",, '), [
    "https://web.example",
    "https://other.example",
  ]);
});

test("a preview API allows the website preview of the same branch, and nothing else", () => {
  const branchUrl = "pedo-clinic-api-git-claude-x-karendaniel.vercel.app";
  assert.equal(previewWebOrigin("preview", branchUrl), "https://pedo-clinic-web-git-claude-x-karendaniel.vercel.app");
  assert.equal(previewWebOrigin("production", branchUrl), null);
  assert.equal(previewWebOrigin("preview", undefined), null);
  assert.equal(previewWebOrigin("preview", "evil.example"), null);
});
