// Contracts for the receptionist's screens (plan C, docs/rules/roles.md 2-8, finance.md 3-5, vaccinations.md 7).
// She registers children, invites guardians, checks children in, collects bills and sees the daily call list.
// She never sees clinical notes or totals.
import { z } from "zod";
import { normalizePhone } from "./phone.ts";

const day = z.iso.date();
const id = z.number().int().positive();

export const AVATARS = ["bunny", "lion", "bear", "giraffe"] as const;
export const CHILD_COLOURS = ["mint", "sun", "sky", "peach"] as const;

/** A mobile number typed the local way, stored in E.164. */
const phone = z.string().transform((v, ctx) => {
  const e164 = normalizePhone(v);
  if (!e164) ctx.addIssue({ code: "custom", message: "Not a mobile number." });
  return e164 ?? "";
});

export const registerChildRequestSchema = z.object({
  nameAr: z.string().trim().min(1).max(80),
  nameEn: z.string().trim().min(1).max(80).nullable(),
  birthDate: day,
  sex: z.enum(["FEMALE", "MALE"]),
  branchId: id,
  avatar: z.enum(AVATARS),
  colour: z.enum(CHILD_COLOURS),
});

export const inviteRequestSchema = z.object({
  phone,
  name: z.string().trim().min(1).max(80),
  relationship: z.enum(["MOTHER", "FATHER", "GRANDPARENT", "OTHER"]),
});

export const PARENTS = ["MOTHER", "FATHER"] as const;

/**
 * The mother's and father's numbers for a child (roles.md 9). GUARDIAN: that parent has an account here; ENTERED:
 * a parent typed it in the app; NOT_AVAILABLE: a parent said there is none; MISSING: the app must still ask.
 */
export const parentPhonesSchema = z.object({
  parents: z.array(
    z.object({
      relationship: z.enum(PARENTS),
      phone: z.string().nullable(),
      source: z.enum(["GUARDIAN", "ENTERED", "NOT_AVAILABLE", "MISSING"]),
    }),
  ),
});

/** A parent fills in the missing numbers; phone null means "not available". */
export const setParentPhonesRequestSchema = z.object({
  entries: z
    .array(z.object({ relationship: z.enum(PARENTS), phone: phone.nullable() }))
    .min(1)
    .max(2)
    .refine((e) => new Set(e.map((x) => x.relationship)).size === e.length, "Each parent once."),
});

/** The code goes out once by WhatsApp and is never stored in clear; null when she already has an account. */
export const codeResultSchema = z.object({ guardianId: z.number(), code: z.string().nullable() });

export const childGuardiansSchema = z.object({
  guardians: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      phone: z.string(),
      relationship: z.enum(["MOTHER", "FATHER", "GRANDPARENT", "OTHER"]),
      /** INVITED: no password yet; ACTIVE: signed up; CLOSED: account closed (roles.md 8). */
      status: z.enum(["INVITED", "ACTIVE", "CLOSED"]),
      inviteExpiresAt: z.string().nullable(),
    }),
  ),
});

/** Why the child came, picked at check-in (visits.md 10). OTHER carries the receptionist's few words. */
export const VISIT_REASONS = ["CHECK_UP", "VACCINE", "FEVER", "COUGH_COLD", "TUMMY", "RASH", "OTHER"] as const;

export const checkInRequestSchema = z
  .object({
    childId: id,
    branchId: id,
    visitTypeId: id,
    reason: z.enum(VISIT_REASONS),
    reasonNote: z.string().trim().min(1).max(100).nullable().default(null),
  })
  .refine((v) => (v.reason === "OTHER") === (v.reasonNote !== null), {
    message: "Write a few words when the reason is Other, and only then.",
    path: ["reasonNote"],
  });

/** Today's visits at the desk: no clinical detail, only who, where, and whether the bill is collected. */
export const deskSchema = z.object({
  today: day,
  branches: z.array(z.object({ id: z.number(), code: z.string(), nameAr: z.string(), nameEn: z.string() })),
  visitTypes: z.array(z.object({ id: z.number(), nameAr: z.string(), nameEn: z.string() })),
  visits: z.array(
    z.object({
      id: z.number(),
      openedAt: z.string(),
      branchId: z.number(),
      visitType: z.object({ nameAr: z.string(), nameEn: z.string() }),
      child: z.object({
        id: z.number(),
        nameAr: z.string(),
        nameEn: z.string().nullable(),
        avatar: z.string(),
        colour: z.string(),
      }),
      collected: z.boolean(),
      /** The doctor called the child in (visits.md 10); the desk shows "In room". */
      inRoom: z.boolean(),
      /** The doctor finished the visit, so the bill is ready (visits.md 11). */
      seen: z.boolean(),
    }),
  ),
});

const lineSchema = z.object({
  kind: z.enum(["VISIT_FEE", "FOLLOW_UP_FEE", "VACCINE"]),
  label: z.string(),
  amountPiastres: z.number(),
  /** Why the fee is what it is: FREE_FOLLOW_UP is 0 (finance.md 1); FULL_FEE has no follow-up fee yet (8). */
  note: z.enum(["FREE_FOLLOW_UP", "NOT_MARKED", "NO_PRICE", "FULL_FEE"]).nullable(),
});

/** The bill she collects (finance.md 3-4): fee and vaccine lines, the discount, and what is due. */
export const billSchema = z.object({
  visitId: z.number(),
  collected: z.boolean(),
  collectedAt: z.string().nullable(),
  lines: z.array(lineSchema),
  discountPiastres: z.number(),
  discountReason: z.string().nullable(),
  totalPiastres: z.number(),
});

export const collectRequestSchema = z
  .object({
    discountPiastres: z.number().int().min(0).max(100_000_000),
    discountReason: z.string().trim().max(200).nullable(),
  })
  .refine((b) => b.discountPiastres === 0 || (b.discountReason ?? "") !== "", {
    message: "A discount needs a reason.",
    path: ["discountReason"],
  });

/** What she recorded today, without any sum (finance.md 4-5). */
export const myExpensesSchema = z.object({
  expenses: z.array(
    z.object({
      id: z.number(),
      branchId: z.number(),
      category: z.string(),
      amountPiastres: z.number(),
      note: z.string().nullable(),
    }),
  ),
});

/**
 * The daily call list (vaccinations.md 7): what is due in the next 3 days, one row per guardian, child and day,
 * so two doses on the same day make one message.
 */
export const callListSchema = z.object({
  today: day,
  items: z.array(
    z.object({
      child: z.object({ id: z.number(), nameAr: z.string(), nameEn: z.string().nullable() }),
      branchId: z.number(),
      on: day,
      due: z.array(
        z.object({
          kind: z.enum(["VACCINE", "FOLLOW_UP"]),
          vaccine: z.object({ name: z.string(), doseNumber: z.number() }).nullable(),
        }),
      ),
      guardian: z.object({ id: z.number(), name: z.string(), phone: z.string(), language: z.enum(["AR", "EN"]) }),
      /** The WhatsApp message, written in her language; the receptionist presses send. */
      message: z.string(),
    }),
  ),
});

export type RegisterChildRequest = z.infer<typeof registerChildRequestSchema>;
export type InviteRequest = z.input<typeof inviteRequestSchema>;
export type ChildGuardians = z.infer<typeof childGuardiansSchema>;
export type ParentPhones = z.infer<typeof parentPhonesSchema>;
export type SetParentPhonesRequest = z.infer<typeof setParentPhonesRequestSchema>;
export type Desk = z.infer<typeof deskSchema>;
export type CheckInRequest = z.infer<typeof checkInRequestSchema>;
export type Bill = z.infer<typeof billSchema>;
export type CollectRequest = z.infer<typeof collectRequestSchema>;
export type MyExpenses = z.infer<typeof myExpensesSchema>;
export type CallList = z.infer<typeof callListSchema>;
