import assert from "node:assert/strict";
import { test } from "node:test";
import { formatCode, normalizeCode } from "./codes.ts";
import { normalizePhone } from "./phone.ts";

test("Egyptian mobile numbers become E.164", () => {
  assert.equal(normalizePhone("0100 123 4567"), "+201001234567");
  assert.equal(normalizePhone("00201001234567"), "+201001234567");
  assert.equal(normalizePhone("+20 100-123-4567"), "+201001234567");
  assert.equal(normalizePhone("12345"), null);
  assert.equal(normalizePhone("hello"), null);
});

test("codes are typed forgivingly and shown in two halves", () => {
  assert.equal(normalizeCode(" abcde-1o2il "), "ABCDE10211");
  assert.equal(formatCode("ABCDE12345"), "ABCDE-12345");
});
