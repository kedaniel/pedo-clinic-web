// The follow-up fee and the income split (docs/rules/finance.md 8-9): Karen's example of 500, 300 and 300 with a
// discount of 100, the visit fee while no follow-up fee is set, and collected bills that never change.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { billSchema, financeReportSchema } from "@pedo/shared";
import { db } from "../../src/lib/db.ts";
import { clinicToday } from "../../src/lib/days.ts";
import { useServer } from "./helpers.ts";
import { seedClinic, signIn } from "./staff-seed.ts";

const { call } = useServer();
const today = clinicToday();
const DAY = 86_400_000;
const tokens: Record<string, string> = {};
let branchId = 0;
let visitTypeId = 0;

before(async () => {
  await seedClinic();
  tokens.doctor = await signIn(call, "d@example.test");
  tokens.reception = await signIn(call, "r@example.test");
  await db().bill.updateMany({ data: { collectedAt: null } });
  branchId = (await db().branch.findFirstOrThrow({ orderBy: { id: "asc" } })).id;
  visitTypeId = (await db().visitType.findFirstOrThrow({ orderBy: { id: "asc" } })).id;
  await db().visitFee.update({
    where: { branchId_visitTypeId: { branchId, visitTypeId } },
    data: { amountPiastres: 50_000 },
  });
});

const data = (r: { body: unknown }) => (r.body as { data: unknown }).data;
const send = (method: string, path: string, body?: unknown, who = "reception") => call(method, path, body, tokens[who]);
const billOf = async (id: number) => billSchema.parse(data(await send("GET", `/visits/${id}/bill`)));
const collect = async (id: number, discountPiastres = 0) =>
  assert.equal(
    (
      await send("POST", `/visits/${id}/bill/collect`, {
        discountPiastres,
        discountReason: discountPiastres ? "Demo" : null,
      })
    ).status,
    204,
  );
const setFee = async (amountPiastres: number | null) => {
  const body = { visitFees: [], vaccinePrices: [], governmentFees: [], followUpFees: [{ branchId, amountPiastres }] };
  assert.equal((await send("PUT", "/prices", body)).status, 403, "only the doctor sets the fee");
  assert.equal((await send("PUT", "/prices", body, "doctor")).status, 204);
};

/** A child whose paid visit was some days ago, back today for a follow-up. Returns today's visit. */
async function followUp(daysSincePaid: number): Promise<number> {
  const child = await db().child.create({
    data: {
      nameAr: "تجربة",
      birthDate: new Date("2024-01-01"),
      sex: "FEMALE",
      avatar: "lion",
      colour: "mint",
      branchId,
    },
  });
  const base = { childId: child.id, branchId, visitTypeId };
  await db().visit.create({ data: { ...base, kind: "NEW", openedAt: new Date(Date.now() - daysSincePaid * DAY) } });
  return (await db().visit.create({ data: { ...base, kind: "FOLLOW_UP" } })).id;
}

test("a paid follow-up costs the follow-up fee; without one, the visit fee; inside two weeks nothing", async () => {
  const paid = await followUp(20);
  const line = async (id: number) => {
    const { kind, amountPiastres, note } = (await billOf(id)).lines[0]!;
    return [kind, amountPiastres, note];
  };
  await setFee(null);
  assert.deepEqual(await line(paid), ["FOLLOW_UP_FEE", 50_000, "FULL_FEE"]);
  await setFee(30_000);
  assert.deepEqual(await line(paid), ["FOLLOW_UP_FEE", 30_000, null]);
  assert.deepEqual(await line(await followUp(14)), ["FOLLOW_UP_FEE", 0, "FREE_FOLLOW_UP"]);
});

test("income splits into visit, follow-up and vaccine fees, with the discount apart; collected bills stay", async () => {
  const child = await db().child.create({
    data: { nameAr: "تجربة", birthDate: new Date("2024-01-01"), sex: "MALE", avatar: "lion", colour: "mint", branchId },
  });
  const visit = await db().visit.create({ data: { childId: child.id, branchId, visitTypeId, kind: "NEW" } });
  const product = await db().vaccineProduct.findFirstOrThrow({ where: { programme: "PRIVATE" } });
  const key = { branchId, productId: product.id };
  await db().vaccinePrice.upsert({
    where: { branchId_productId: key },
    create: { ...key, amountPiastres: 30_000 },
    update: { amountPiastres: 30_000 },
  });
  const doctor = await db().user.findFirstOrThrow({ where: { role: "DOCTOR" } });
  await db().vaccineDose.create({
    data: {
      childId: child.id,
      productId: product.id,
      doseNumber: 1,
      givenOn: new Date(today),
      visitId: visit.id,
      source: "CLINIC",
      status: "VERIFIED",
      recordedById: doctor.id,
    },
  });
  const later = await followUp(20);
  await collect(visit.id, 10_000);
  await collect(later);
  await setFee(35_000);
  assert.equal((await billOf(later)).totalPiastres, 30_000, "a collected bill keeps its amount");
  const r = financeReportSchema.parse(
    data(await send("GET", `/finance/report?from=${today}&to=${today}`, undefined, "doctor")),
  );
  for (const t of [r.total, r.branches.find((b) => b.id === branchId)!.totals]) {
    assert.deepEqual(
      [t.feesPiastres, t.followUpsPiastres, t.visitsPiastres, t.vaccinesPiastres, t.discountsPiastres],
      [50_000, 30_000, 80_000, 30_000, 10_000],
    );
    assert.equal(t.incomePiastres, 100_000);
  }
});
