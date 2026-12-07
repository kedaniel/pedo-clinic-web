import assert from "node:assert/strict";
import { test } from "node:test";
import { databaseUrlFor, parseOrigins, previewWebOrigin } from "../../src/lib/config.ts";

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

test("a preview never falls back to the production database", () => {
  const DATABASE_URL = "postgresql://prod.example/db";
  const PREVIEW_DATABASE_URL = "postgresql://demo.example/db";
  assert.equal(databaseUrlFor({ VERCEL_ENV: "production", DATABASE_URL, PREVIEW_DATABASE_URL }), DATABASE_URL);
  assert.equal(databaseUrlFor({ DATABASE_URL }), DATABASE_URL);
  assert.equal(databaseUrlFor({ VERCEL_ENV: "preview", DATABASE_URL, PREVIEW_DATABASE_URL }), PREVIEW_DATABASE_URL);
  assert.throws(() => databaseUrlFor({ VERCEL_ENV: "preview", DATABASE_URL }));
});
