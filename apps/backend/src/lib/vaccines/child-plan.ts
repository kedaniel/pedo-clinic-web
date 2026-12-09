// A child's vaccines for the doctor (vaccinations.md 3, 5): which products he planned, the timeline with catch-up,
// his date overrides, doses given at a visit, and his review of guardians' reports.
import { ErrorCode, vaccineTimeline, DUE_SOON_DAYS, type ChildVaccinePlan } from "@pedo/shared";
import { db } from "../db.ts";
import { clinicDay, dateOf, dayOf } from "../days.ts";
import { ApiError } from "../http/api-error.ts";
import { notFound } from "../http/helpers.ts";
import { isEditable } from "../visits/window.ts";

export async function readChildPlan(childId: number, today: string): Promise<ChildVaccinePlan | null> {
  const child = await db().child.findUnique({
    where: { id: childId },
    select: {
      birthDate: true,
      vaccinePlan: { select: { productId: true } },
      vaccineDoses: {
        orderBy: { doseNumber: "asc" },
        select: { id: true, productId: true, doseNumber: true, givenOn: true, source: true, status: true },
      },
      doseOverrides: { select: { productId: true, doseNumber: true, dueOn: true } },
    },
  });
  if (!child) return null;
  const products = await db().vaccineProduct.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, programme: true, doseRules: true },
  });
  const planned = new Set(child.vaccinePlan.map((p) => p.productId));
  const ctx = { ...child, birthDate: dayOf(child.birthDate), today, planned };
  return { today, products: products.map((p) => productPlan(ctx, p)) };
}

interface PlanContext {
  birthDate: string;
  today: string;
  planned: Set<number>;
  vaccineDoses: {
    id: number;
    productId: number;
    doseNumber: number;
    givenOn: Date;
    source: "CLINIC" | "GUARDIAN";
    status: "VERIFIED" | "REPORTED" | "REJECTED";
  }[];
  doseOverrides: { productId: number; doseNumber: number; dueOn: Date }[];
}

type ProductRow = {
  id: number;
  name: string;
  programme: "GOVERNMENT" | "PRIVATE";
  doseRules: Parameters<typeof vaccineTimeline>[0]["rules"];
};

function productPlan(ctx: PlanContext, p: ProductRow): ChildVaccinePlan["products"][number] {
  const records = ctx.vaccineDoses
    .filter((d) => d.productId === p.id)
    .map(({ productId: _p, ...d }) => ({ ...d, givenOn: dayOf(d.givenOn) }));
  const given = records
    .filter((r) => r.status !== "REJECTED")
    .map((r) => ({ ...r, status: r.status as "VERIFIED" | "REPORTED" }));
  const overrides = Object.fromEntries(
    ctx.doseOverrides.filter((o) => o.productId === p.id).map((o) => [o.doseNumber, dayOf(o.dueOn)]),
  );
  const planned = ctx.planned.has(p.id);
  const timeline = planned
    ? vaccineTimeline({
        birthDate: ctx.birthDate,
        today: ctx.today,
        rules: p.doseRules,
        given,
        overrides,
        dueWithinDays: DUE_SOON_DAYS,
      })
    : [];
  const doses = timeline.map((d) => ({
    doseNumber: d.doseNumber,
    status: d.status,
    on: "on" in d ? d.on : null,
    overridden: "overridden" in d ? d.overridden : false,
  }));
  return { id: p.id, name: p.name, programme: p.programme, planned, doses, records };
}

async function requireChild(childId: number) {
  if ((await db().child.count({ where: { id: childId } })) === 0) throw notFound("Child");
}

/** The products the doctor ticks for the child. Unticking one keeps its records; only the plan changes. */
export async function setChildPlan(childId: number, productIds: number[]): Promise<void> {
  await requireChild(childId);
  const ids = [...new Set(productIds)];
  if ((await db().vaccineProduct.count({ where: { id: { in: ids } } })) !== ids.length) throw notFound("Vaccine");
  await db().$transaction([
    db().childVaccinePlan.deleteMany({ where: { childId } }),
    db().childVaccinePlan.createMany({ data: ids.map((productId) => ({ childId, productId })) }),
  ]);
}

export async function setOverride(
  userId: number,
  childId: number,
  o: { productId: number; doseNumber: number; dueOn: string | null },
) {
  await requireChild(childId);
  const key = { childId, productId: o.productId, doseNumber: o.doseNumber };
  if (o.dueOn === null) {
    await db().vaccineDateOverride.deleteMany({ where: key });
    return;
  }
  const rule = await db().doseRule.count({ where: { productId: o.productId, doseNumber: o.doseNumber } });
  if (!rule) throw notFound("Dose");
  await db().vaccineDateOverride.upsert({
    where: { childId_productId_doseNumber: key },
    create: { ...key, dueOn: dateOf(o.dueOn), setById: userId },
    update: { dueOn: dateOf(o.dueOn), setById: userId },
  });
}

/** A dose given at this visit: verified at once, dated the visit day (vaccinations.md 5). */
export async function giveDose(userId: number, visitId: number, dose: { productId: number; doseNumber: number }) {
  const visit = await db().visit.findUnique({ where: { id: visitId }, select: { childId: true, openedAt: true } });
  if (!visit) throw notFound("Visit");
  if (!isEditable(visit.openedAt, new Date())) throw new ApiError(ErrorCode.CONFLICT, "This visit is locked.");
  const rule = await db().doseRule.count({ where: { productId: dose.productId, doseNumber: dose.doseNumber } });
  if (!rule) throw notFound("Dose");
  const now = new Date();
  try {
    const row = await db().vaccineDose.create({
      data: {
        childId: visit.childId,
        ...dose,
        visitId,
        givenOn: dateOf(clinicDay(visit.openedAt)),
        source: "CLINIC",
        status: "VERIFIED",
        recordedById: userId,
        verifiedById: userId,
        verifiedAt: now,
      },
      select: { id: true },
    });
    return row.id;
  } catch (err) {
    if ((err as { code?: string }).code === "P2002")
      throw new ApiError(ErrorCode.CONFLICT, "This dose is already recorded.");
    throw err;
  }
}

/** Verifies (optionally correcting the date) or rejects a guardian's report. Clinic doses are not reviewed. */
export async function reviewDose(
  userId: number,
  id: number,
  review: { action: "VERIFY"; givenOn?: string } | { action: "REJECT" },
  today: string,
) {
  const dose = await db().vaccineDose.findUnique({
    where: { id },
    select: { source: true, status: true, child: { select: { birthDate: true } } },
  });
  if (!dose) throw notFound("Dose");
  if (dose.source !== "GUARDIAN" || dose.status !== "REPORTED")
    throw new ApiError(ErrorCode.CONFLICT, "Only a pending guardian report can be reviewed.");
  if (review.action === "REJECT") {
    await db().vaccineDose.update({
      where: { id },
      data: { status: "REJECTED", verifiedById: userId, verifiedAt: new Date() },
    });
    return;
  }
  if (review.givenOn && (review.givenOn > today || dateOf(review.givenOn) < dose.child.birthDate)) {
    throw new ApiError(ErrorCode.VALIDATION_FAILED, "givenOn: must be between the birth date and today.");
  }
  await db().vaccineDose.update({
    where: { id },
    data: {
      status: "VERIFIED",
      verifiedById: userId,
      verifiedAt: new Date(),
      ...(review.givenOn ? { givenOn: dateOf(review.givenOn) } : {}),
    },
  });
}
