import assert from "node:assert/strict";
import { test } from "node:test";
import { ERROR_CODES, ERROR_STATUS, errorBodySchema, loginRequestSchema } from "./index.ts";

test("every error code has an HTTP status", () => {
  for (const code of ERROR_CODES) assert.ok(ERROR_STATUS[code] >= 400, code);
});

test("login normalises email to lowercase and trimmed", () => {
  const parsed = loginRequestSchema.parse({ email: "  Doc@Example.TEST ", password: "x" });
  assert.equal(parsed.email, "doc@example.test");
});

test("error envelope rejects unknown codes", () => {
  assert.equal(errorBodySchema.safeParse({ error: { code: "NOPE", message: "x" } }).success, false);
  assert.equal(errorBodySchema.safeParse({ error: { code: "NOT_FOUND", message: "x" } }).success, true);
});
