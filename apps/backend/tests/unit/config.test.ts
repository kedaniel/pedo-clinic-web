import assert from "node:assert/strict";
import { test } from "node:test";
import { databaseUrlFor, parseOrigins, previewWebOrigins } from "../../src/lib/config.ts";

test("CORS origins tolerate trailing slashes, quotes and spaces", () => {
  assert.deepEqual(parseOrigins(' https://web.example/ , "https://other.example",, '), [
    "https://web.example",
    "https://other.example",
  ]);
});

test("a preview API allows the website previews of its team, and nothing else", () => {
  const branchUrl = "pedo-clinic-api-git-claude-x-karendaniel.vercel.app";
  const origins = previewWebOrigins("preview", branchUrl);
  const allows = (o: string) => origins.some((x) => (typeof x === "string" ? x === o : x.test(o)));
  assert.ok(allows("https://pedo-clinic-web-git-claude-x-karendaniel.vercel.app"));
  assert.ok(allows("https://pedo-clinic-web-ab12cd34e-karendaniel.vercel.app"), "a deployment link");
  assert.ok(!allows("https://pedo-clinic-web-ab12cd34e-someoneelse.vercel.app"));
  assert.ok(!allows("https://pedo-clinic-web-x-karendaniel.vercel.app.evil.test"));
  assert.ok(!allows("https://evil.test"));
  assert.deepEqual(previewWebOrigins("production", branchUrl), []);
  assert.deepEqual(previewWebOrigins("preview", undefined), []);
  assert.deepEqual(previewWebOrigins("preview", "evil.example"), []);
});

test("a preview never falls back to the production database", () => {
  const DATABASE_URL = "postgresql://prod.example/db";
  const PREVIEW_DATABASE_URL = "postgresql://demo.example/db";
  assert.equal(databaseUrlFor({ VERCEL_ENV: "production", DATABASE_URL, PREVIEW_DATABASE_URL }), DATABASE_URL);
  assert.equal(databaseUrlFor({ DATABASE_URL }), DATABASE_URL);
  assert.equal(databaseUrlFor({ VERCEL_ENV: "preview", DATABASE_URL, PREVIEW_DATABASE_URL }), PREVIEW_DATABASE_URL);
  assert.throws(() => databaseUrlFor({ VERCEL_ENV: "preview", DATABASE_URL }));
});
