// Contracts for the doctor's visit screen (plan B2, docs/rules/visits.md 3-5, finance.md 1).
import { z } from "zod";
import { doseLineSchema } from "./rx-text.ts";

const day = z.iso.date();
const instant = z.iso.datetime();
const named = z.object({ nameAr: z.string(), nameEn: z.string() });
const visibility = z.enum(["DOCTOR_ONLY", "SHARED"]);
const kind = z.enum(["NEW", "FOLLOW_UP"]);

/** Comments and documents can be edited for this long after they are written (visits.md 5, 7). */
export const EDIT_WINDOW_HOURS = 24;

const commentSchema = z.object({
  id: z.number(),
  body: z.string(),
  visibility,
  createdAt: instant,
  /** After this the comment is locked; a later fix is a correction comment. */
  editableUntil: instant,
  editable: z.boolean(),
  correctsId: z.number().nullable(),
  author: z.string().nullable(),
  /** How many earlier versions are kept (every change keeps who and when). */
  revisions: z.number(),
});

export const visitDetailSchema = z.object({
  today: day,
  id: z.number(),
  on: day,
  openedAt: instant,
  editable: z.boolean(),
  /** The doctor tapped Finish visit (visits.md 11); notes stay editable while `editable`. */
  finished: z.boolean(),
  kind: kind.nullable(),
  weightGrams: z.number().nullable(),
  heightMm: z.number().nullable(),
  headMm: z.number().nullable(),
  followUpOn: day.nullable(),
  /** As written within 24 hours; later fixes are corrections, oldest first (visits.md 14). */
  diagnosis: z.string().nullable(),
  diagnosisCorrections: z.array(
    z.object({ id: z.number(), body: z.string(), createdAt: instant, author: z.string().nullable() }),
  ),
  branch: named,
  visitType: named,
  childId: z.number(),
  /** The weight from an earlier visit, so the doctor sees whether today's is needed (medicines.md 5). */
  lastWeight: z.object({ grams: z.number(), on: day }).nullable(),
  /** The child's last paid visit before this one, for the free follow-up window (finance.md 1). */
  lastPaidVisitOn: day.nullable(),
  comments: z.array(commentSchema),
});

/** The doctor's list of a child's visits, newest first. */
export const childVisitsSchema = z.object({
  visits: z.array(
    z.object({
      id: z.number(),
      on: day,
      kind: kind.nullable(),
      branch: named,
      comments: z.number(),
      /** The current diagnosis: the last correction, or the one written at the visit. */
      diagnosis: z.string().nullable(),
      diagnosisCorrected: z.boolean(),
      /** From prescriptions that were not replaced; dose is null on lines from before 2026-12-12. */
      medicines: z.array(
        z.object({
          id: z.number(),
          tradeName: z.string(),
          strength: z.string(),
          dose: doseLineSchema.nullable(),
          instructions: z.string(),
        }),
      ),
    }),
  ),
});

const diagnosis = z.string().trim().min(1).max(500);

export const correctDiagnosisRequestSchema = z.object({ body: diagnosis });

export const updateVisitRequestSchema = z
  .object({
    kind: kind.optional(),
    /** 0.5 kg to 199.999 kg; grams avoid decimals on the wire. */
    weightGrams: z.number().int().min(500).max(199_999).optional(),
    /** Length or height, 30 to 220 cm, and head circumference, 25 to 65 cm, in millimetres (growth.md 1). */
    heightMm: z.number().int().min(300).max(2200).optional(),
    headMm: z.number().int().min(250).max(650).optional(),
    followUpOn: day.nullable().optional(),
    diagnosis: diagnosis.nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Nothing to change.");

const body = z.string().trim().min(1).max(4000);

export const addCommentRequestSchema = z.object({
  body,
  visibility,
  correctsId: z.number().int().positive().optional(),
});

export const editCommentRequestSchema = z
  .object({ body: body.optional(), visibility: visibility.optional() })
  .refine((v) => v.body !== undefined || v.visibility !== undefined, "Nothing to change.");

export type VisitDetail = z.infer<typeof visitDetailSchema>;
export type ChildVisits = z.infer<typeof childVisitsSchema>;
export type UpdateVisitRequest = z.infer<typeof updateVisitRequestSchema>;
export type AddCommentRequest = z.infer<typeof addCommentRequestSchema>;
export type EditCommentRequest = z.infer<typeof editCommentRequestSchema>;
