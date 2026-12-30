import assert from "node:assert/strict";
import { test } from "node:test";
import { birthDateIssue, callLink, codeLink, codeMessage, whatsappLink } from "./reception-models.ts";

test("the WhatsApp link keeps only the digits and encodes the message", () => {
  assert.equal(whatsappLink("+201001234567", "a b&c"), "https://wa.me/201001234567?text=a%20b%26c");
  assert.equal(whatsappLink("0100 123 4567", "x"), "https://wa.me/201001234567?text=x", "typed the local way");
  assert.equal(whatsappLink("0100 123 4567"), "https://wa.me/201001234567", "a plain chat has no text");
  assert.equal(callLink("0100 123 4567"), "tel:+201001234567", "calls the registered number in full");
});

test("code messages carry the formatted code and the site in both languages", () => {
  const invite = codeMessage("invite", "ABCDE12345", "https://example.test");
  assert.match(invite, /ABCDE-12345/);
  assert.match(invite, /https:\/\/example\.test/);
  assert.match(invite, /I have an invitation code/);
  assert.match(invite, /https:\/\/example\.test\/#\/join\?code=ABCDE12345/, "the link fills the code in");
  assert.match(codeMessage("reset", "ABCDE12345", "x"), /24/);
});

test("the code link opens the join or reset screen with the code filled in", () => {
  assert.equal(codeLink("invite", "ABCDE12345", "https://s.test"), "https://s.test/#/join?code=ABCDE12345");
  assert.equal(codeLink("reset", "ABCDE12345", "https://s.test"), "https://s.test/#/reset?code=ABCDE12345");
});

test("a birth date must be there and not in the future; today is a newborn", () => {
  assert.equal(birthDateIssue("", "2026-12-30"), "MISSING");
  assert.equal(birthDateIssue("2026-12-31", "2026-12-30"), "FUTURE");
  assert.equal(birthDateIssue("2026-12-30", "2026-12-30"), null);
});
