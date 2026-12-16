import assert from "node:assert/strict";
import { test } from "node:test";
import { previewApiUrl, sameOriginApiUrl } from "./preview-api.ts";

test("a branch preview of the website finds the API preview of the same branch", () => {
  assert.equal(
    previewApiUrl("pedo-clinic-web-git-claude-x-karendaniel.vercel.app"),
    "https://pedo-clinic-api-git-claude-x-karendaniel.vercel.app",
  );
  assert.equal(previewApiUrl("pedo-clinic-web.vercel.app"), null, "production keeps VITE_API_URL");
  assert.equal(previewApiUrl("localhost"), null);
  assert.equal(previewApiUrl("pedo-clinic-web-git-x.vercel.app.evil.test"), null);
});

test("only the live website uses its own /api path", () => {
  assert.equal(sameOriginApiUrl("pedo-clinic-web.vercel.app"), "/api");
  assert.equal(sameOriginApiUrl("pedo-clinic-web-git-claude-x-karendaniel.vercel.app"), null);
  assert.equal(sameOriginApiUrl("localhost"), null);
});
