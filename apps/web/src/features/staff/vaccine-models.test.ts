import assert from "node:assert/strict";
import { test } from "node:test";
import { daysOrNull, ruleRowsOf, rulesOf, dosesAtVisit, vaccineHistory } from "./vaccine-models.ts";

test("days are whole numbers, Arabic digits included", () => {
  assert.equal(daysOrNull(" 61 "), 61);
  assert.equal(daysOrNull("٦١"), 61);
  assert.equal(daysOrNull("6.5"), null);
  assert.equal(daysOrNull(""), null);
});

test("rules are numbered in order and the minimum age defaults to the recommended one", () => {
  assert.deepEqual(rulesOf([{ recommended: "61", min: "", gap: "", max: "" }]), [
    { doseNumber: 1, recommendedAgeDays: 61, minAgeDays: 61, minGapDays: null, maxAgeDays: null },
  ]);
  const two = rulesOf([
    { recommended: "61", min: "42", gap: "", max: "730" },
    { recommended: "122", min: "70", gap: "28", max: "" },
  ]);
  assert.deepEqual(
    two?.map((r) => [r.doseNumber, r.minGapDays, r.maxAgeDays]),
    [
      [1, null, 730],
      [2, 28, null],
    ],
  );
});

test("an incomplete or out-of-order row blocks saving", () => {
  assert.equal(rulesOf([{ recommended: "", min: "", gap: "", max: "" }]), null);
  assert.equal(rulesOf([{ recommended: "61", min: "70", gap: "", max: "" }]), null, "minimum above recommended");
  assert.equal(rulesOf([{ recommended: "61", min: "", gap: "", max: "30" }]), null, "maximum below recommended");
  assert.equal(rulesOf([{ recommended: "61", min: "", gap: "x", max: "" }]), null);
});

test("saved rules come back as text rows, with one empty row for a new product", () => {
  assert.deepEqual(ruleRowsOf([]), [{ recommended: "", min: "", gap: "", max: "" }]);
  assert.deepEqual(
    ruleRowsOf([{ doseNumber: 1, recommendedAgeDays: 61, minAgeDays: 42, minGapDays: null, maxAgeDays: null }]),
    [{ recommended: "61", min: "42", gap: "", max: "" }],
  );
});

type Plan = Parameters<typeof dosesAtVisit>[0];
type Dose = Plan["products"][number]["doses"][number];
const dose = (doseNumber: number, status: Dose["status"], on: string | null): Dose => ({
  doseNumber,
  status,
  on,
  overridden: false,
});
const product = (id: number, doses: Dose[], more: Partial<Plan["products"][number]> = {}) => ({
  id,
  name: `V${id}`,
  programme: "PRIVATE" as const,
  planned: true,
  doses,
  records: [],
  ...more,
});
const names = (list: { product: { name: string }; dose: Dose; next: boolean }[]) =>
  list.map((w) => `${w.product.name}.${w.dose.doseNumber}${w.next ? "" : " waits"}`);

test("the visit splits planned doses into overdue, due today and later", () => {
  const plan: Plan = {
    today: "2026-12-30",
    products: [
      product(1, [dose(1, "GIVEN", "2026-10-01"), dose(2, "OVERDUE", "2026-12-20"), dose(3, "OVERDUE", "2026-12-25")]),
      product(2, [dose(1, "DUE", "2026-12-30"), dose(2, "UPCOMING", "2027-02-01")]),
      product(3, [dose(1, "DUE", "2026-12-31"), dose(2, "UPCOMING", "2027-03-01")]),
      product(4, [dose(1, "SKIPPED", null)]),
      product(5, [dose(1, "DUE", "2026-12-30")], { planned: false }),
    ],
  };
  const { overdue, today, later } = dosesAtVisit(plan, "2026-12-30");
  assert.deepEqual(names(overdue), ["V1.2", "V1.3 waits"], "one dose of a vaccine is recorded at a time");
  assert.deepEqual(names(today), ["V2.1"]);
  assert.deepEqual(names(later), ["V3.1"], "tomorrow is not due today");
});

test("the vaccine history is newest first, with unplanned vaccines and without rejected reports", () => {
  const record = (id: number, givenOn: string, status: "REPORTED" | "VERIFIED" | "REJECTED") => ({
    id,
    doseNumber: 1,
    givenOn,
    source: "GUARDIAN" as const,
    status,
  });
  const plan: Plan = {
    today: "2026-12-30",
    products: [
      product(1, [], { records: [record(1, "2026-05-01", "VERIFIED"), record(2, "2026-06-01", "REJECTED")] }),
      product(2, [], { planned: false, records: [record(3, "2026-08-01", "REPORTED")] }),
    ],
  };
  assert.deepEqual(
    vaccineHistory(plan).map((r) => [r.name, r.id]),
    [
      ["V2", 3],
      ["V1", 1],
    ],
  );
});
