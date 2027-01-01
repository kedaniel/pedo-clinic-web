// The doctor's report (finance.md 6): money collected in a range of clinic days, per branch and in total.
// Income is what the receptionist collected (bill lines minus the discount), dated by collection; expenses are
// dated by the day spent. Discounts are listed with their reasons (finance.md 4).
import type { FinanceReport } from "@pedo/shared";
import type { BillLineKind } from "../../generated/prisma/enums.ts";
import { db } from "../db.ts";
import { clinicDay, clinicDayRange, dateOf } from "../days.ts";

type Totals = FinanceReport["total"];
type BillLines = { kind: BillLineKind; amountPiastres: number }[];

const empty = (): Totals => ({
  bills: 0,
  visitsPiastres: 0,
  feesPiastres: 0,
  followUpsPiastres: 0,
  vaccinesPiastres: 0,
  discountsPiastres: 0,
  incomePiastres: 0,
  expensesPiastres: 0,
  netPiastres: 0,
});

function addBill(t: Totals, lines: BillLines, discount: number) {
  const sum = (kind: BillLineKind) => lines.filter((l) => l.kind === kind).reduce((s, l) => s + l.amountPiastres, 0);
  t.bills += 1;
  t.feesPiastres += sum("VISIT_FEE");
  t.followUpsPiastres += sum("FOLLOW_UP_FEE");
  t.vaccinesPiastres += sum("VACCINE");
  t.discountsPiastres += discount;
}

function finish(t: Totals): Totals {
  t.visitsPiastres = t.feesPiastres + t.followUpsPiastres;
  t.incomePiastres = t.visitsPiastres + t.vaccinesPiastres - t.discountsPiastres;
  t.netPiastres = t.incomePiastres - t.expensesPiastres;
  return t;
}

async function loadRange(from: string, to: string) {
  const spent = { gte: dateOf(from), lte: dateOf(to) };
  return Promise.all([
    db().branch.findMany({ orderBy: { id: "asc" }, select: { id: true, nameAr: true, nameEn: true } }),
    db().bill.findMany({
      where: { collectedAt: { gte: clinicDayRange(from).from, lt: clinicDayRange(to).to } },
      orderBy: { collectedAt: "asc" },
      select: {
        visitId: true,
        collectedAt: true,
        discountPiastres: true,
        discountReason: true,
        visit: { select: { branchId: true } },
        lines: { select: { kind: true, amountPiastres: true } },
      },
    }),
    db().expense.groupBy({ by: ["branchId"], where: { spentOn: spent }, _sum: { amountPiastres: true } }),
    db().expense.groupBy({ by: ["categoryId"], where: { spentOn: spent }, _sum: { amountPiastres: true } }),
    db().expenseCategory.findMany({ select: { id: true, name: true } }),
  ]);
}

export async function financeReport(from: string, to: string): Promise<FinanceReport> {
  const [branches, bills, byBranch, byCategory, categories] = await loadRange(from, to);
  const per = new Map(branches.map((b) => [b.id, empty()]));
  const total = empty();
  for (const bill of bills) {
    addBill(per.get(bill.visit.branchId)!, bill.lines, bill.discountPiastres);
    addBill(total, bill.lines, bill.discountPiastres);
  }
  for (const e of byBranch) {
    per.get(e.branchId)!.expensesPiastres = e._sum.amountPiastres ?? 0;
    total.expensesPiastres += e._sum.amountPiastres ?? 0;
  }
  const names = new Map(categories.map((c) => [c.id, c.name]));
  return {
    from,
    to,
    branches: branches.map((b) => ({ ...b, totals: finish(per.get(b.id)!) })),
    total: finish(total),
    discounts: bills
      .filter((b) => b.discountPiastres > 0)
      .map((b) => ({
        visitId: b.visitId,
        on: clinicDay(b.collectedAt!),
        branchId: b.visit.branchId,
        amountPiastres: b.discountPiastres,
        reason: b.discountReason ?? "",
      })),
    expensesByCategory: byCategory
      .map((c) => ({ category: names.get(c.categoryId) ?? "", amountPiastres: c._sum.amountPiastres ?? 0 }))
      .sort((a, b) => b.amountPiastres - a.amountPiastres),
  };
}
