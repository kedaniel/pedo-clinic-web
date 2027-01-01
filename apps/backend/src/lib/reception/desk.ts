// The front desk (visits.md 1, finance.md 3-4): check a child in, which opens the visit; today's visits without
// clinical detail; and the bill she collects, with a discount that needs a reason. A collected bill is final.
import { ErrorCode, type Bill, type CheckInRequest, type CollectRequest, type Desk } from "@pedo/shared";
import { db } from "../db.ts";
import { clinicDayRange } from "../days.ts";
import { ApiError } from "../http/api-error.ts";
import { notFound } from "../http/helpers.ts";
import { isPaid } from "../visits/edit.ts";

const conflict = (message: string) => new ApiError(ErrorCode.CONFLICT, message);

/** Opens a visit for a child who arrived. A child has at most one visit a day. */
export async function checkIn(userId: number, input: CheckInRequest, today: string) {
  const { from, to } = clinicDayRange(today);
  const [child, branch, type, already] = await Promise.all([
    db().child.count({ where: { id: input.childId } }),
    db().branch.count({ where: { id: input.branchId } }),
    db().visitType.count({ where: { id: input.visitTypeId } }),
    db().visit.count({ where: { childId: input.childId, openedAt: { gte: from, lt: to } } }),
  ]);
  if (!child || !branch || !type) throw notFound("Child, branch or visit type");
  if (already) throw conflict("This child is already checked in today.");
  const row = await db().visit.create({ data: { ...input, openedById: userId }, select: { id: true } });
  return row.id;
}

export async function readDesk(today: string): Promise<Desk> {
  const { from, to } = clinicDayRange(today);
  const named = { select: { id: true, nameAr: true, nameEn: true }, orderBy: { id: "asc" } } as const;
  const [branches, visitTypes, visits] = await Promise.all([
    db().branch.findMany({ select: { id: true, code: true, nameAr: true, nameEn: true }, orderBy: { id: "asc" } }),
    db().visitType.findMany(named),
    db().visit.findMany({
      where: { openedAt: { gte: from, lt: to } },
      orderBy: { openedAt: "asc" },
      select: {
        id: true,
        openedAt: true,
        branchId: true,
        visitType: { select: { nameAr: true, nameEn: true } },
        child: { select: { id: true, nameAr: true, nameEn: true, avatar: true, colour: true } },
        bill: { select: { collectedAt: true } },
        calledInAt: true,
        finishedAt: true,
      },
    }),
  ]);
  return {
    today,
    branches,
    visitTypes,
    visits: visits.map(({ bill, openedAt, calledInAt, finishedAt, ...v }) => ({
      ...v,
      openedAt: openedAt.toISOString(),
      collected: Boolean(bill?.collectedAt),
      inRoom: calledInAt !== null,
      seen: finishedAt !== null,
    })),
  };
}

async function loadVisit(visitId: number) {
  const visit = await db().visit.findUnique({
    where: { id: visitId },
    select: {
      childId: true,
      branchId: true,
      visitTypeId: true,
      openedAt: true,
      kind: true,
      visitType: { select: { nameAr: true, nameEn: true } },
      branch: { select: { governmentVaccineFeePiastres: true, followUpFeePiastres: true } },
      vaccineDoses: {
        orderBy: { id: "asc" },
        select: { id: true, doseNumber: true, product: { select: { id: true, name: true, programme: true } } },
      },
      bill: {
        select: {
          collectedAt: true,
          discountPiastres: true,
          discountReason: true,
          lines: { orderBy: { id: "asc" }, select: { kind: true, amountPiastres: true, vaccineDoseId: true } },
        },
      },
    },
  });
  if (!visit) throw notFound("Visit");
  return visit;
}

type Visit = Awaited<ReturnType<typeof loadVisit>>;
type Line = Bill["lines"][number] & { vaccineDoseId: number | null };

/** Free inside the window; after it the branch's follow-up fee, or the visit fee until the doctor sets one. */
async function followUpLine(v: Visit, visitFee: number | null): Promise<Line> {
  const base = { kind: "FOLLOW_UP_FEE" as const, label: v.visitType.nameEn, vaccineDoseId: null };
  if (!(await isPaid(v.childId, v.openedAt, "FOLLOW_UP"))) {
    return { ...base, amountPiastres: 0, note: "FREE_FOLLOW_UP" };
  }
  const own = v.branch.followUpFeePiastres;
  if (own !== null) return { ...base, amountPiastres: own, note: null };
  return visitFee === null
    ? { ...base, amountPiastres: 0, note: "NO_PRICE" }
    : { ...base, amountPiastres: visitFee, note: "FULL_FEE" };
}

async function feeLine(v: Visit): Promise<Line> {
  const label = v.visitType.nameEn;
  const fee = await db().visitFee.findUnique({
    where: { branchId_visitTypeId: { branchId: v.branchId, visitTypeId: v.visitTypeId } },
  });
  const base = { kind: "VISIT_FEE" as const, label, vaccineDoseId: null };
  if (v.kind === "FOLLOW_UP") return followUpLine(v, fee?.amountPiastres ?? null);
  if (!fee) return { ...base, amountPiastres: 0, note: "NO_PRICE" };
  if (v.kind === null) return { ...base, amountPiastres: fee.amountPiastres, note: "NOT_MARKED" };
  return { ...base, amountPiastres: fee.amountPiastres, note: null };
}

/** The lines as they would be charged now: the fee by the follow-up rule, and each dose given at this visit. */
async function computeLines(v: Visit): Promise<Line[]> {
  const prices = await db().vaccinePrice.findMany({ where: { branchId: v.branchId } });
  const vaccines: Line[] = v.vaccineDoses.map((d) => {
    const label = `${d.product.name} · ${d.doseNumber}`;
    const base = { kind: "VACCINE" as const, label, vaccineDoseId: d.id };
    if (d.product.programme === "GOVERNMENT") {
      return { ...base, amountPiastres: v.branch.governmentVaccineFeePiastres, note: null };
    }
    const price = prices.find((p) => p.productId === d.product.id);
    return { ...base, amountPiastres: price?.amountPiastres ?? 0, note: price ? null : "NO_PRICE" };
  });
  return [await feeLine(v), ...vaccines];
}

function storedLines(v: Visit): Line[] {
  return v.bill!.lines.map((l) => {
    const dose = v.vaccineDoses.find((d) => d.id === l.vaccineDoseId);
    const label = dose ? `${dose.product.name} · ${dose.doseNumber}` : v.visitType.nameEn;
    return { ...l, label, note: null };
  });
}

export async function readBill(visitId: number): Promise<Bill> {
  const v = await loadVisit(visitId);
  const collected = Boolean(v.bill?.collectedAt);
  const lines = collected ? storedLines(v) : await computeLines(v);
  const discountPiastres = collected ? v.bill!.discountPiastres : 0;
  const sum = lines.reduce((s, l) => s + l.amountPiastres, 0);
  return {
    visitId,
    collected,
    collectedAt: v.bill?.collectedAt?.toISOString() ?? null,
    lines: lines.map(({ vaccineDoseId: _d, ...l }) => l),
    discountPiastres,
    discountReason: collected ? v.bill!.discountReason : null,
    totalPiastres: sum - discountPiastres,
  };
}

/** Collects the bill once: the lines are written as charged, with the discount and its reason. */
export async function collectBill(userId: number, visitId: number, body: CollectRequest, now: Date): Promise<void> {
  const v = await loadVisit(visitId);
  if (v.bill?.collectedAt) throw conflict("This bill is already collected.");
  if (v.kind === null) throw conflict("The doctor has not marked this visit as new or follow-up yet.");
  const lines = await computeLines(v);
  const sum = lines.reduce((s, l) => s + l.amountPiastres, 0);
  if (body.discountPiastres > sum) {
    throw new ApiError(ErrorCode.VALIDATION_FAILED, "discountPiastres: must not exceed the bill.");
  }
  const bill = {
    discountPiastres: body.discountPiastres,
    discountReason: body.discountPiastres ? body.discountReason : null,
    collectedAt: now,
    collectedById: userId,
  };
  await db().$transaction(async (tx) => {
    const row = await tx.bill.upsert({ where: { visitId }, create: { visitId, ...bill }, update: bill });
    await tx.billLine.deleteMany({ where: { billId: row.id } });
    await tx.billLine.createMany({
      data: lines.map((l) => ({
        billId: row.id,
        kind: l.kind,
        amountPiastres: l.amountPiastres,
        vaccineDoseId: l.vaccineDoseId,
      })),
    });
  });
}
