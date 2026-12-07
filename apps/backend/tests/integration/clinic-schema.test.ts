// The clinic invariants that live in the database (plan F1): each CHECK and partial index refuses a bad row.
import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { db, disconnectDb } from "../../src/lib/db.ts";
import { resetDb } from "./helpers.ts";

beforeEach(resetDb);
after(disconnectDb);

const PHONE = "+201000000001";

async function branch() {
  return db().branch.create({
    data: { code: "test", nameAr: "فرع", nameEn: "Branch", addressAr: "-", addressEn: "-", whatsappPhone: PHONE },
  });
}

async function child() {
  const b = await branch();
  const c = await db().child.create({
    data: { nameAr: "طفل", birthDate: new Date("2025-01-15"), sex: "FEMALE", branchId: b.id, avatar: "a", colour: "c" },
  });
  return { branchId: b.id, childId: c.id };
}

async function visit() {
  const ids = await child();
  const type = await db().visitType.create({ data: { nameAr: "كشف", nameEn: "Consultation" } });
  const v = await db().visit.create({ data: { childId: ids.childId, branchId: ids.branchId, visitTypeId: type.id } });
  return { ...ids, visitId: v.id };
}

async function product() {
  return db().vaccineProduct.create({
    data: { name: "Fake-Vax", programme: "PRIVATE", parentNoteAr: "-", parentNoteEn: "-" },
  });
}

test("a guardian needs a phone, staff need an email, and phones are E.164", async () => {
  await assert.rejects(db().user.create({ data: { role: "GUARDIAN", name: "x", email: "g@example.test" } }));
  await assert.rejects(db().user.create({ data: { role: "DOCTOR", name: "x", phone: PHONE } }));
  await assert.rejects(db().user.create({ data: { role: "GUARDIAN", name: "x", phone: "01000000001" } }));
  await db().user.create({ data: { role: "GUARDIAN", name: "x", phone: PHONE } });
});

test("a child needs an Arabic name", async () => {
  const b = await branch();
  const data = { nameAr: "  ", birthDate: new Date("2025-01-15"), sex: "MALE" as const, branchId: b.id };
  await assert.rejects(db().child.create({ data: { ...data, avatar: "a", colour: "c" } }));
});

test("an allergy is either a medicine or exactly one food", async () => {
  const { childId } = await child();
  await assert.rejects(db().allergy.create({ data: { childId, kind: "MEDICINE", foodCode: "egg" } }));
  await assert.rejects(db().allergy.create({ data: { childId, kind: "FOOD", foodCode: "egg", otherFood: "kiwi" } }));
  await assert.rejects(db().allergy.create({ data: { childId, kind: "FOOD" } }));
  await db().allergy.create({ data: { childId, kind: "FOOD", otherFood: "kiwi" } });
});

test("only a school report carries report text", async () => {
  const { visitId } = await visit();
  await assert.rejects(
    db().document.create({ data: { visitId, kind: "PRESCRIPTION", language: "AR", reportText: "x" } }),
  );
  await assert.rejects(db().document.create({ data: { visitId, kind: "SCHOOL_REPORT", language: "EN" } }));
  await db().document.create({
    data: { visitId, kind: "SCHOOL_REPORT", language: "EN", reportText: "Fit for school." },
  });
});

test("dose rules keep their ages in order", async () => {
  const p = await product();
  const rule = { productId: p.id, doseNumber: 1, recommendedAgeDays: 60, minAgeDays: 90 };
  await assert.rejects(db().doseRule.create({ data: rule }));
  await db().doseRule.create({ data: { ...rule, minAgeDays: 42, maxAgeDays: 365 } });
});

test("a clinic dose is verified at a visit, and one live record exists per dose", async () => {
  const { childId, visitId } = await visit();
  const p = await product();
  const dose = { childId, productId: p.id, doseNumber: 1, givenOn: new Date("2025-03-15") };
  await assert.rejects(db().vaccineDose.create({ data: { ...dose, source: "CLINIC", status: "REPORTED", visitId } }));
  await db().vaccineDose.create({ data: { ...dose, source: "GUARDIAN", status: "REJECTED" } });
  await db().vaccineDose.create({ data: { ...dose, source: "GUARDIAN", status: "REPORTED" } });
  await assert.rejects(db().vaccineDose.create({ data: { ...dose, source: "CLINIC", status: "VERIFIED", visitId } }));
});

test("a discount needs a reason, and a vaccine bill line names its dose", async () => {
  const { visitId } = await visit();
  await assert.rejects(db().bill.create({ data: { visitId, discountPiastres: 5000 } }));
  const bill = await db().bill.create({ data: { visitId, discountPiastres: 5000, discountReason: "Sibling" } });
  await assert.rejects(db().billLine.create({ data: { billId: bill.id, kind: "VACCINE", amountPiastres: 100 } }));
  await db().billLine.create({ data: { billId: bill.id, kind: "VISIT_FEE", amountPiastres: 0 } });
});
