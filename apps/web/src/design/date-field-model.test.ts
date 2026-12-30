import assert from "node:assert/strict";
import { test } from "node:test";
import { isFullDay, isTypingKey } from "./date-field-model.ts";

test("a year still being typed is not a full day (DR-89)", () => {
  for (const day of ["", "0002-01-12", "0020-01-12", "0202-01-12"]) assert.equal(isFullDay(day), false, day);
  assert.equal(isFullDay("2027-01-12"), true);
});

test("digits and deleting are typing; moving around is not", () => {
  for (const key of ["1", "٣", "Backspace", "ArrowUp"]) assert.equal(isTypingKey(key), true, key);
  for (const key of ["Tab", "Enter", "Shift", "ArrowLeft"]) assert.equal(isTypingKey(key), false, key);
});
