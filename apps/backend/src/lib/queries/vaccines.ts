// A child's vaccine timeline (docs/rules/vaccinations.md 3, 5): the products the doctor planned, each with its
// doses given, reported, due or skipped, computed by the shared rule. Rejected reports never count.
import { addDays, DUE_SOON_DAYS, vaccineTimeline, type DueSoon, type VaccineTimeline } from "@pedo/shared";
import type { AuthContext } from "../auth/require-auth.ts";
import { db } from "../db.ts";
import { dayOf } from "../days.ts";
import { childScope } from "../permissions/scope.ts";

async function loadChildVaccines(auth: AuthContext, childIds: number[] | null) {
  return db().child.findMany({
    where: { ...(childIds ? { id: { in: childIds } } : {}), ...childScope(auth) },
    select: {
      id: true,
      birthDate: true,
      vaccinePlan: {
        orderBy: { productId: "asc" },
        select: {
          product: {
            select: {
              id: true,
              name: true,
              programme: true,
              parentNoteAr: true,
              parentNoteEn: true,
              diseases: { select: { disease: { select: { code: true, nameAr: true, nameEn: true } } } },
              doseRules: {
                select: {
                  doseNumber: true,
                  recommendedAgeDays: true,
                  minAgeDays: true,
                  minGapDays: true,
                  maxAgeDays: true,
                },
              },
            },
          },
        },
      },
      vaccineDoses: {
        where: { status: { not: "REJECTED" } },
        select: { productId: true, doseNumber: true, givenOn: true, status: true },
      },
      doseOverrides: { select: { productId: true, doseNumber: true, dueOn: true } },
    },
  });
}

type ChildVaccines = Awaited<ReturnType<typeof loadChildVaccines>>[number];

function timelineOf(child: ChildVaccines, today: string, dueWithinDays: number): VaccineTimeline["products"] {
  const birthDate = dayOf(child.birthDate);
  return child.vaccinePlan.map(({ product }) => {
    const given = child.vaccineDoses
      .filter((d) => d.productId === product.id)
      .map((d) => ({
        doseNumber: d.doseNumber,
        givenOn: dayOf(d.givenOn),
        status: d.status as "VERIFIED" | "REPORTED",
      }));
    const overrides = Object.fromEntries(
      child.doseOverrides.filter((o) => o.productId === product.id).map((o) => [o.doseNumber, dayOf(o.dueOn)]),
    );
    const doses = vaccineTimeline({ birthDate, today, rules: product.doseRules, given, overrides, dueWithinDays });
    const { doseRules: _rules, diseases, ...rest } = product;
    return { ...rest, diseases: diseases.map((d) => d.disease), doses };
  });
}

export async function findVaccineTimeline(
  auth: AuthContext,
  childId: number,
  today: string,
): Promise<VaccineTimeline | null> {
  const [child] = await loadChildVaccines(auth, [childId]);
  if (!child) return null;
  return { today, products: timelineOf(child, today, DUE_SOON_DAYS) };
}

/** Vaccine doses due within the window or overdue, and follow-ups in the window, for all the caller's children. */
export async function listDueSoon(auth: AuthContext, today: string): Promise<DueSoon> {
  const children = await loadChildVaccines(auth, null);
  const items: DueSoon["items"] = children.flatMap((child) =>
    timelineOf(child, today, DUE_SOON_DAYS).flatMap((product) =>
      product.doses.flatMap((dose) =>
        dose.status === "DUE" || dose.status === "OVERDUE"
          ? [
              {
                childId: child.id,
                kind: "VACCINE" as const,
                on: dose.on,
                overdue: dose.status === "OVERDUE",
                vaccine: { productId: product.id, name: product.name, doseNumber: dose.doseNumber },
              },
            ]
          : [],
      ),
    ),
  );
  const followUps = await db().visit.findMany({
    where: {
      child: childScope(auth),
      followUpOn: { gte: new Date(`${today}T00:00:00Z`), lte: new Date(`${addDays(today, DUE_SOON_DAYS)}T00:00:00Z`) },
    },
    select: { childId: true, followUpOn: true },
  });
  for (const f of followUps) {
    items.push({ childId: f.childId, kind: "FOLLOW_UP", on: dayOf(f.followUpOn!), overdue: false, vaccine: null });
  }
  return { today, items: items.sort((a, b) => a.on.localeCompare(b.on)) };
}
