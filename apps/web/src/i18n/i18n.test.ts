import assert from "node:assert/strict";
import { test } from "node:test";
import { format, translate } from "./i18n.ts";
import { ar, en } from "./messages.ts";

test("Arabic has every English key, none empty, and the same placeholders", () => {
  for (const key of Object.keys(en) as (keyof typeof en)[]) {
    assert.ok(ar[key].trim(), `ar ${key} is empty`);
    const holes = (s: string) => [...new Set([...s.matchAll(/\{(\w+)(?::[^}]*)?\}/g)].map((m) => m[1]))].sort();
    assert.deepEqual(holes(ar[key]), holes(en[key]), `placeholders differ for ${key}`);
  }
});

test("format fills placeholders and leaves unknown ones visible", () => {
  assert.equal(format("Here's {name}", { name: "Ali" }), "Here's Ali");
  assert.equal(format("{a} {b}", { a: 1 }), "1 {b}");
});

test("Arabic plurals pick the right form and drop the number for one and two", () => {
  const ageYM = translate("ar", "home.ageYearsMonths", { y: 3, m: 1 });
  assert.equal(ageYM, "3 سنوات وشهر");
  assert.equal(translate("ar", "home.ageMonths", { n: 2 }), "شهران");
  assert.equal(translate("ar", "home.ageMonths", { n: 9 }), "9 شهور");
  assert.equal(translate("ar", "home.ageMonths", { n: 11 }), "11 شهرًا");
  assert.equal(translate("en", "home.ageMonths", { n: 9 }), "9 months");
});
