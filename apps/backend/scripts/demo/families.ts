// Three fake families with visits, documents, vaccines and bills, dated relative to today so ages and due dates
// stay meaningful. Stands in for what the receptionist and the doctor would enter (roadmap F4).
import { addDays, growthValueAt } from "@pedo/shared";
import type { Prisma } from "../../src/generated/prisma/client.ts";
import type { Catalogue } from "./catalogue.ts";

type Tx = Prisma.TransactionClient;
type Staff = { doctorId: number; receptionistId: number };
type Ctx = { tx: Tx; cat: Catalogue; staff: Staff; today: string };

const day = (d: string) => new Date(`${d}T00:00:00Z`);
const at = (d: string, hhmm = "09:30") => new Date(`${d}T${hhmm}:00Z`);

type GuardianSeed = {
  childId: number;
  phone: string;
  name: string;
  relationship: "MOTHER" | "FATHER" | "GRANDPARENT";
  active: boolean;
};

type ChildSeed = {
  nameAr: string;
  nameEn: string;
  ageDays: number;
  sex: "FEMALE" | "MALE";
  branch: string;
  avatar: string;
  colour: string;
};

async function child(ctx: Ctx, c: ChildSeed): Promise<number> {
  const { nameAr, nameEn, sex, avatar, colour } = c;
  const branchId = ctx.cat.branches[c.branch]!;
  const birthDate = day(addDays(ctx.today, -c.ageDays));
  const by = ctx.staff.receptionistId;
  const row = await ctx.tx.child.create({
    data: { nameAr, nameEn, sex, avatar, colour, branchId, birthDate, createdById: by, updatedById: by },
  });
  return row.id;
}

type VisitSeed = {
  childId: number;
  branch: string;
  on: string;
  kind: "NEW" | "FOLLOW_UP";
  weightGrams: number;
  followUpOn?: string;
  diagnosis?: string;
};

/** Length and head a little above the WHO median for the child's age, so the demo growth chart has points. */
export async function measuresOf(tx: Tx, childId: number, on: string) {
  const c = await tx.child.findUniqueOrThrow({ where: { id: childId }, select: { birthDate: true, sex: true } });
  const age = Math.round((day(on).getTime() - c.birthDate.getTime()) / 86_400_000);
  const mm = (cm: number | null) => (cm === null ? null : Math.round(cm * 10));
  return { heightMm: mm(growthValueAt("height", c.sex, age, 0.4)), headMm: mm(growthValueAt("head", c.sex, age, 0.2)) };
}

const feeLine = (kind: VisitSeed["kind"], fee: number) =>
  kind === "FOLLOW_UP"
    ? ({ kind: "FOLLOW_UP_FEE", amountPiastres: 0 } as const)
    : ({ kind: "VISIT_FEE", amountPiastres: fee } as const);

/** A visit with a bill: the visit fee (0 for a free follow-up) plus a line per vaccine dose given. */
async function visit(
  ctx: Ctx,
  v: VisitSeed,
  vaccines: { product: string; doseNumber: number }[] = [],
): Promise<number> {
  const { tx, cat, staff } = ctx;
  const branchId = cat.branches[v.branch]!;
  const key = { branchId, visitTypeId: cat.visitTypes.consultation };
  const fee = await tx.visitFee.findUniqueOrThrow({ where: { branchId_visitTypeId: key } });
  const row = await tx.visit.create({
    data: {
      childId: v.childId,
      branchId,
      visitTypeId: cat.visitTypes.consultation,
      kind: v.kind,
      openedAt: at(v.on),
      openedById: staff.receptionistId,
      weightGrams: v.weightGrams,
      ...(await measuresOf(tx, v.childId, v.on)),
      ...{ followUpOn: v.followUpOn ? day(v.followUpOn) : null, diagnosis: v.diagnosis ?? null },
    },
  });
  const bill = await tx.bill.create({
    data: { visitId: row.id, collectedAt: at(v.on, "10:15"), collectedById: staff.receptionistId },
  });
  await tx.billLine.create({ data: { billId: bill.id, ...feeLine(v.kind, fee.amountPiastres) } });
  for (const d of vaccines) {
    const productId = cat.vaccines[d.product]!;
    const dose = await tx.vaccineDose.create({
      data: {
        childId: v.childId,
        productId,
        doseNumber: d.doseNumber,
        givenOn: day(v.on),
        source: "CLINIC",
        status: "VERIFIED",
        visitId: row.id,
        recordedById: staff.doctorId,
        verifiedById: staff.doctorId,
        verifiedAt: at(v.on),
      },
    });
    const price = await tx.vaccinePrice.findUnique({ where: { branchId_productId: { branchId, productId } } });
    const branch = await tx.branch.findUniqueOrThrow({ where: { id: branchId } });
    const amountPiastres = price?.amountPiastres ?? branch.governmentVaccineFeePiastres;
    await tx.billLine.create({ data: { billId: bill.id, kind: "VACCINE", vaccineDoseId: dose.id, amountPiastres } });
  }
  return row.id;
}

async function comment(ctx: Ctx, visitId: number, body: string, visibility: "SHARED" | "DOCTOR_ONLY") {
  await ctx.tx.visitComment.create({ data: { visitId, body, visibility, authorId: ctx.staff.doctorId } });
}

async function plan(ctx: Ctx, childId: number, products: string[]) {
  const data = products.map((p) => ({ childId, productId: ctx.cat.vaccines[p]! }));
  await ctx.tx.childVaccinePlan.createMany({ data });
}

/** Salma (3 years): a paid visit five days ago with a prescription, follow-up due in five days. */
async function salmaWithPrescription(ctx: Ctx): Promise<number> {
  const t = ctx.today;
  const salma = await child(ctx, {
    nameAr: "سلمى مينا",
    nameEn: "Salma Mina",
    ageDays: 3 * 365 + 40,
    sex: "FEMALE",
    branch: "nozha",
    avatar: "bunny",
    colour: "mint",
  });
  const v = await visit(ctx, {
    childId: salma,
    branch: "nozha",
    on: addDays(t, -5),
    kind: "NEW",
    weightGrams: 14200,
    followUpOn: addDays(t, 5),
    diagnosis: "Acute otitis media, right ear",
  });
  await comment(ctx, v, "Ear infection. Finish the full antibiotic course.", "SHARED");
  await comment(ctx, v, "Demo note: right ear drum red and bulging.", "DOCTOR_ONLY");
  const doc = await ctx.tx.document.create({
    data: { visitId: v, kind: "PRESCRIPTION", language: "AR", authorId: ctx.staff.doctorId, sentAt: new Date() },
  });
  const amox = ctx.cat.medicines.amox!;
  await ctx.tx.prescriptionItem.create({
    data: {
      documentId: doc.id,
      position: 1,
      medicineId: amox.id,
      doseMg: 350,
      suggestedDoseMg: 350,
      doseAmount: 7,
      doseUnit: "ML",
      dosesPerDay: 2,
      durationKind: "DAYS",
      durationDays: 7,
      instructions: "يرج جيدًا قبل الاستعمال، ويحفظ في الثلاجة",
    },
  });
  await ctx.tx.foodTried.createMany({
    data: [
      { childId: salma, foodCode: "egg", triedOn: day(addDays(t, -800)) },
      { childId: salma, foodCode: "peanut", triedOn: day(addDays(t, -760)) },
    ],
  });
  return salma;
}

/** Mona: Ali (10 months, five doses given, MMR next) and Salma (3 years, a recent visit with a prescription). */
async function familyOne(ctx: Ctx): Promise<GuardianSeed[]> {
  const t = ctx.today;
  const ali = await child(ctx, {
    nameAr: "علي مينا",
    nameEn: "Ali Mina",
    ageDays: 300,
    sex: "MALE",
    branch: "nozha",
    avatar: "lion",
    colour: "sun",
  });
  await plan(ctx, ali, ["Demo Hexa", "Demo Rota", "Demo MMR"]);
  const doses: [number, { product: string; doseNumber: number }[]][] = [
    [
      239,
      [
        { product: "Demo Hexa", doseNumber: 1 },
        { product: "Demo Rota", doseNumber: 1 },
      ],
    ],
    [
      178,
      [
        { product: "Demo Hexa", doseNumber: 2 },
        { product: "Demo Rota", doseNumber: 2 },
      ],
    ],
    [117, [{ product: "Demo Hexa", doseNumber: 3 }]],
  ];
  for (const [daysAgo, given] of doses) {
    const v = await visit(
      ctx,
      { childId: ali, branch: "nozha", on: addDays(t, -daysAgo), kind: "NEW", weightGrams: 9000 - daysAgo * 12 },
      given,
    );
    await comment(ctx, v, "Vaccines given. Mild fever is normal for a day.", "SHARED");
  }
  const salma = await salmaWithPrescription(ctx);
  const phone = "+201000000101";
  return [
    { childId: ali, phone, name: "Demo Mona", relationship: "MOTHER", active: true },
    { childId: salma, phone, name: "Demo Mona", relationship: "MOTHER", active: true },
  ];
}

/** Youssef (2 months, first doses due in 2 days): his mother has not joined yet; his father has. */
async function familyTwo(ctx: Ctx): Promise<GuardianSeed[]> {
  const youssef = await child(ctx, {
    nameAr: "يوسف كريم",
    nameEn: "Youssef Karim",
    ageDays: 59,
    sex: "MALE",
    branch: "triumph",
    avatar: "bear",
    colour: "sky",
  });
  await plan(ctx, youssef, ["Demo Hexa", "Demo Rota", "Demo MMR"]);
  const v = await visit(ctx, {
    childId: youssef,
    branch: "triumph",
    on: addDays(ctx.today, -45),
    kind: "NEW",
    weightGrams: 4300,
  });
  await comment(ctx, v, "Healthy newborn check. Next visit for the two-month vaccines.", "SHARED");
  return [
    { childId: youssef, phone: "+201000000201", name: "Demo Heba", relationship: "MOTHER", active: false },
    { childId: youssef, phone: "+201000000202", name: "Demo Karim", relationship: "FATHER", active: true },
  ];
}

/** Penicillin (through Demo-Amox) and egg allergies, and asthma. */
async function nourMedical(ctx: Ctx, nour: number): Promise<void> {
  const { tx, staff } = ctx;
  await tx.allergy.createMany({
    data: [
      { childId: nour, kind: "MEDICINE", medicineId: ctx.cat.medicines.amox!.id, createdById: staff.doctorId },
      { childId: nour, kind: "FOOD", foodCode: "egg", createdById: staff.doctorId },
    ],
  });
  await tx.chronicCondition.create({ data: { childId: nour, name: "Bronchial asthma", createdById: staff.doctorId } });
}

/** Nour (6 years): penicillin and egg allergies, asthma, a school report, MMR reported by her grandmother. */
async function familyThree(ctx: Ctx): Promise<GuardianSeed[]> {
  const { tx, staff, today } = ctx;
  const nour = await child(ctx, {
    nameAr: "نور هاني",
    nameEn: "Nour Hany",
    ageDays: 6 * 365 + 100,
    sex: "FEMALE",
    branch: "gardenia",
    avatar: "giraffe",
    colour: "peach",
  });
  await plan(ctx, nour, ["Demo MMR"]);
  await nourMedical(ctx, nour);
  const mmr = ctx.cat.vaccines["Demo MMR"]!;
  const reported = { childId: nour, productId: mmr, source: "GUARDIAN" as const, recordedById: null };
  await tx.vaccineDose.create({
    data: {
      ...reported,
      doseNumber: 1,
      givenOn: day(addDays(today, -5 * 365)),
      status: "VERIFIED",
      verifiedById: staff.doctorId,
      verifiedAt: at(addDays(today, -30)),
    },
  });
  await tx.vaccineDose.create({
    data: { ...reported, doseNumber: 2, givenOn: day(addDays(today, -4 * 365)), status: "REPORTED" },
  });
  const v = await visit(ctx, {
    childId: nour,
    branch: "gardenia",
    on: addDays(today, -20),
    kind: "NEW",
    weightGrams: 21000,
  });
  await comment(ctx, v, "Fit for school sports. Keep the inhaler in her bag.", "SHARED");
  await tx.document.create({
    data: {
      visitId: v,
      kind: "SCHOOL_REPORT",
      ...{ language: "EN", sentAt: new Date() },
      authorId: staff.doctorId,
      reportText: "Demo report: Nour is fit to attend school and take part in sports.",
    },
  });
  return [
    { childId: nour, phone: "+201000000301", name: "Demo Samira", relationship: "GRANDPARENT", active: true },
    { childId: nour, phone: "+201000000302", name: "Demo Dina", relationship: "MOTHER", active: false },
  ];
}

async function expenses(ctx: Ctx) {
  const [rent, supplies, , salaries] = ctx.cat.expenseCategories;
  const branchId = ctx.cat.branches.nozha!;
  await ctx.tx.expense.createMany({
    data: [
      {
        spentOn: day(addDays(ctx.today, -3)),
        branchId,
        categoryId: rent!,
        amountPiastres: 800000,
        createdById: ctx.staff.doctorId,
      },
      {
        spentOn: day(ctx.today),
        branchId,
        categoryId: supplies!,
        amountPiastres: 45000,
        note: "Demo gloves",
        createdById: ctx.staff.receptionistId,
      },
      {
        spentOn: day(addDays(ctx.today, -1)),
        branchId,
        categoryId: salaries!,
        amountPiastres: 1200000,
        note: "Demo nurse salary",
        createdById: ctx.staff.doctorId,
      },
    ],
  });
}

/** Creates the families; returns the guardians for the caller to invite (accounts go through the real services). */
export async function createFamilies(tx: Tx, cat: Catalogue, staff: Staff, today: string): Promise<GuardianSeed[]> {
  const ctx = { tx, cat, staff, today };
  const guardians = [...(await familyOne(ctx)), ...(await familyTwo(ctx)), ...(await familyThree(ctx))];
  await expenses(ctx);
  return guardians;
}

/**
 * Children's names before Karen asked for first name plus father's name (2026-12-12), so databases loaded
 * earlier are renamed in place by the loader.
 */
export const DEMO_CHILD_RENAMES = [
  { from: "Salma", nameAr: "سلمى مينا", nameEn: "Salma Mina" },
  { from: "Ali", nameAr: "علي مينا", nameEn: "Ali Mina" },
  { from: "Youssef", nameAr: "يوسف كريم", nameEn: "Youssef Karim" },
  { from: "Nour", nameAr: "نور هاني", nameEn: "Nour Hany" },
] as const;
