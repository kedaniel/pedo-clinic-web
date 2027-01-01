import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { BOOKLET, bookletFor, bookletPage } from "./booklet.ts";

/** Every pair of words on a page, wherever it sits. */
function pairs(value: unknown): [string, string][] {
  if (!value || typeof value !== "object") return [];
  if (Array.isArray(value) && value.length === 2 && value.every((v) => typeof v === "string")) {
    return [value as [string, string]];
  }
  return Object.values(value).flatMap(pairs);
}

const digits = (text: string) => (text.match(/\d+/g) ?? []).map(Number).sort((a, b) => a - b);

test("every line is in Arabic and in English, with the same numbers in both", () => {
  for (const page of BOOKLET) {
    const lines = pairs(page);
    assert.ok(lines.length > 10, page.id);
    for (const [ar, en] of lines) {
      assert.match(ar, /[\u0600-\u06FF]/, `${page.id}: ${en}`);
      assert.doesNotMatch(en, /[\u0600-\u06FF]/, `${page.id}: ${en}`);
      assert.doesNotMatch(ar, /[٠-٩]/, "Western digits only (DECISIONS 40)");
      assert.deepEqual(digits(ar), digits(en), `${page.id}: ${en}`);
    }
  }
});

test("every picture a page names is in the app", () => {
  const pictures = BOOKLET.flatMap((p) => p.blocks.flatMap((b) => (b.groups ?? []).flatMap((g) => g.picture ?? [])));
  assert.equal(pictures.length, 4, "the four burping positions");
  for (const file of pictures) assert.ok(existsSync(new URL(`../../../../public${file}`, import.meta.url)), file);
});

test("page addresses are unique, and an unknown one finds nothing", () => {
  assert.equal(new Set(BOOKLET.map((p) => p.id)).size, BOOKLET.length);
  assert.equal(bookletPage("toys")?.chapter, "growth");
  assert.equal(bookletPage("safe-sleep"), undefined, "waits for the doctor");
  assert.equal(bookletPage("medicines"), undefined, "waits for two unreadable words on the card");
});

test("the pages for the child's age come first and no page is lost or repeated", () => {
  const newborn = bookletFor(0, 1);
  assert.equal(newborn.now[0]!.id, "burping");
  assert.ok(!newborn.now.some((p) => p.id === "teeth-potty-screens"));
  for (const [from, to] of [
    [0, 1],
    [12, 24],
    [60, 216],
  ] as const) {
    const { now, chapters } = bookletFor(from, to);
    const ids = [...now, ...chapters.flatMap((c) => c.pages)].map((p) => p.id);
    assert.deepEqual([...ids].sort(), BOOKLET.map((p) => p.id).sort());
  }
});
