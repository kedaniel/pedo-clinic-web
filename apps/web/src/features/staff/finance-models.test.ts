import assert from "node:assert/strict";
import { test } from "node:test";
import { localToday, piastresOf, poundsOf, priceDraftOf, pricesRequestOf, rangeOf } from "./finance-models.ts";

test("pounds typed become piastres, Arabic digits and comma included", () => {
  assert.equal(piastresOf("500"), 50_000);
  assert.equal(piastresOf("75.5"), 7_550);
  assert.equal(piastresOf("٧٥٫٢٥"), 7_525);
  assert.equal(piastresOf("75,25"), 7_525);
  assert.equal(piastresOf("-5"), null);
  assert.equal(piastresOf("1.234"), null);
  assert.equal(piastresOf(""), null);
  assert.equal(poundsOf(7_550), "75.5");
});

test("ranges: today, this month so far, and the whole of last month across a year end", () => {
  assert.deepEqual(rangeOf("today", "2026-12-09"), { from: "2026-12-09", to: "2026-12-09" });
  assert.deepEqual(rangeOf("month", "2026-12-09"), { from: "2026-12-01", to: "2026-12-09" });
  assert.deepEqual(rangeOf("lastMonth", "2026-12-09"), { from: "2026-11-01", to: "2026-11-30" });
  assert.deepEqual(rangeOf("lastMonth", "2027-01-15"), { from: "2026-12-01", to: "2026-12-31" });
  assert.deepEqual(rangeOf("lastMonth", "2028-03-31"), { from: "2028-02-01", to: "2028-02-29" });
});

test("the device day is printed as YYYY-MM-DD", () => {
  assert.equal(localToday(new Date(2026, 0, 5, 23, 0)), "2026-01-05");
});

test("the price grid round-trips; empty removes a price and bad text blocks saving", () => {
  const grid = {
    branches: [{ id: 1, governmentVaccineFeePiastres: 5_000, followUpFeePiastres: 30_000 }],
    visitTypes: [{ id: 7 }],
    products: [
      { id: 3, programme: "PRIVATE" as const },
      { id: 4, programme: "GOVERNMENT" as const },
    ],
    visitFees: [{ branchId: 1, visitTypeId: 7, amountPiastres: 50_000 }],
    vaccinePrices: [{ branchId: 1, productId: 3, amountPiastres: 125_050 }],
  };
  const draft = priceDraftOf(grid);
  assert.deepEqual(draft, { "fee:1:7": "500", "vax:1:3": "1250.5", "gov:1": "50", "follow:1": "300" });
  assert.deepEqual(pricesRequestOf(grid, draft), {
    visitFees: [{ branchId: 1, visitTypeId: 7, amountPiastres: 50_000 }],
    vaccinePrices: [{ branchId: 1, productId: 3, amountPiastres: 125_050 }],
    followUpFees: [{ branchId: 1, amountPiastres: 30_000 }],
    governmentFees: [{ branchId: 1, amountPiastres: 5_000 }],
  });
  const cleared = pricesRequestOf(grid, { ...draft, "vax:1:3": " ", "gov:1": "", "follow:1": "" });
  assert.equal(cleared?.followUpFees[0]?.amountPiastres, null);
  assert.equal(cleared?.vaccinePrices[0]?.amountPiastres, null);
  assert.equal(cleared?.governmentFees[0]?.amountPiastres, 0);
  assert.equal(pricesRequestOf(grid, { ...draft, "fee:1:7": "abc" }), null);
});
