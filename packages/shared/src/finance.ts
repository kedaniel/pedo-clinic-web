// Contracts for the doctor's money screens (plan B6, docs/rules/finance.md 2-6). Money is whole piastres.
import { z } from "zod";

const day = z.iso.date();
const money = z.number().int().min(0).max(100_000_000);
const id = z.number().int().positive();
const name = z.string().trim().min(1).max(80);
const branchSchema = z.object({ id: z.number(), nameAr: z.string(), nameEn: z.string() });

/** Every price the doctor sets: visit fees per type per branch, the follow-up fee per branch, private vaccine prices, the government fee. */
export const pricesSchema = z.object({
  branches: z.array(
    branchSchema.extend({ governmentVaccineFeePiastres: z.number(), followUpFeePiastres: z.number().nullable() }),
  ),
  visitTypes: z.array(z.object({ id: z.number(), nameAr: z.string(), nameEn: z.string() })),
  products: z.array(z.object({ id: z.number(), name: z.string(), programme: z.enum(["GOVERNMENT", "PRIVATE"]) })),
  visitFees: z.array(z.object({ branchId: z.number(), visitTypeId: z.number(), amountPiastres: z.number() })),
  vaccinePrices: z.array(z.object({ branchId: z.number(), productId: z.number(), amountPiastres: z.number() })),
});

/** Saves the price grid as a whole; a null amount removes that price. */
export const pricesRequestSchema = z.object({
  visitFees: z.array(z.object({ branchId: id, visitTypeId: id, amountPiastres: money.nullable() })).max(200),
  vaccinePrices: z.array(z.object({ branchId: id, productId: id, amountPiastres: money.nullable() })).max(500),
  /** Null: not set, so a paid follow-up is charged the visit fee (finance.md 8). */
  followUpFees: z.array(z.object({ branchId: id, amountPiastres: money.nullable() })).max(20),
  governmentFees: z.array(z.object({ branchId: id, amountPiastres: money })).max(20),
});

export const namePairRequestSchema = z.object({ nameAr: name, nameEn: name });
export const categoryRequestSchema = z.object({ name });

export const expenseCategoriesSchema = z.object({
  branches: z.array(branchSchema),
  categories: z.array(z.object({ id: z.number(), name: z.string() })),
});

export const expenseRequestSchema = z.object({
  spentOn: day,
  branchId: id,
  categoryId: id,
  amountPiastres: money.min(1),
  note: z.string().trim().max(300).nullable(),
});

export const expenseListSchema = z.object({
  expenses: z.array(
    z.object({
      id: z.number(),
      spentOn: day,
      branchId: z.number(),
      category: z.string(),
      amountPiastres: z.number(),
      note: z.string().nullable(),
      recordedBy: z.string().nullable(),
    }),
  ),
});

const totalsSchema = z.object({
  bills: z.number(),
  /** Visit fees and follow-up fees together, then each apart (finance.md 9). */
  visitsPiastres: z.number(),
  feesPiastres: z.number(),
  followUpsPiastres: z.number(),
  vaccinesPiastres: z.number(),
  discountsPiastres: z.number(),
  incomePiastres: z.number(),
  expensesPiastres: z.number(),
  netPiastres: z.number(),
});

/** The doctor's report (finance.md 6): money collected in the range, per branch and in total. */
export const financeReportSchema = z.object({
  from: day,
  to: day,
  branches: z.array(branchSchema.extend({ totals: totalsSchema })),
  total: totalsSchema,
  discounts: z.array(
    z.object({ visitId: z.number(), on: day, branchId: z.number(), amountPiastres: z.number(), reason: z.string() }),
  ),
  expensesByCategory: z.array(z.object({ category: z.string(), amountPiastres: z.number() })),
});

/** A report range: at most a year, from <= to. */
export const reportRangeSchema = z
  .object({ from: day, to: day })
  .refine((r) => r.from <= r.to, "from must not be after to.")
  .refine((r) => Date.parse(r.to) - Date.parse(r.from) <= 366 * 86_400_000, "At most one year.");

export type Prices = z.infer<typeof pricesSchema>;
export type PricesRequest = z.infer<typeof pricesRequestSchema>;
export type ExpenseCategories = z.infer<typeof expenseCategoriesSchema>;
export type ExpenseRequest = z.infer<typeof expenseRequestSchema>;
export type ExpenseList = z.infer<typeof expenseListSchema>;
export type FinanceReport = z.infer<typeof financeReportSchema>;
