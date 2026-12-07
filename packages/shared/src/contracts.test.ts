import assert from "node:assert/strict";
import { test } from "node:test";
import { acceptInviteRequestSchema, ERROR_CODES, ERROR_STATUS, errorBodySchema, loginRequestSchema } from "./index.ts";

test("every error code has an HTTP status", () => {
  for (const code of ERROR_CODES) assert.ok(ERROR_STATUS[code] >= 400, code);
});

test("login takes an email (lowercased) or a mobile number (E.164)", () => {
  assert.deepEqual(loginRequestSchema.parse({ login: "  Doc@Example.TEST ", password: "x" }).login, {
    email: "doc@example.test",
  });
  assert.deepEqual(loginRequestSchema.parse({ login: "0100 123 4567", password: "x" }).login, {
    phone: "+201001234567",
  });
  assert.equal(loginRequestSchema.safeParse({ login: "not a login", password: "x" }).success, false);
});

test("a typed invitation code is normalised; an emailed token is kept as is", () => {
  const password = "long-enough-password";
  assert.equal(acceptInviteRequestSchema.parse({ token: "abcde-1234o", password }).token, "ABCDE12340");
  const link = "Q2xhdWRlLWxpbmstdG9rZW4tZXhhbXBsZS0xMjM0NTY3OA";
  assert.equal(acceptInviteRequestSchema.parse({ token: link, password }).token, link);
});

test("error envelope rejects unknown codes", () => {
  assert.equal(errorBodySchema.safeParse({ error: { code: "NOPE", message: "x" } }).success, false);
  assert.equal(errorBodySchema.safeParse({ error: { code: "NOT_FOUND", message: "x" } }).success, true);
});
