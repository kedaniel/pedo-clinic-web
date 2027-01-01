// The clinic's set-up for demo data: branches, prices, medicines and a FAKE vaccine schedule. Not clinical advice:
// the real schedule and medicines list come from the clinic (TODO.md). Public repo: invented values only.
import type { Prisma } from "../../src/generated/prisma/client.ts";

type Tx = Prisma.TransactionClient;
const EGP = 100;

const BRANCHES = [
  { code: "nozha", nameEn: "Nozha", nameAr: "النزهة", whatsappPhone: "+201000000001" },
  { code: "triumph", nameEn: "Triumph", nameAr: "التريومف", whatsappPhone: "+201000000002" },
  { code: "gardenia", nameEn: "Gardenia", nameAr: "جاردينيا", whatsappPhone: "+201000000003" },
];

const DAYS_PER_MONTH = 30.4375;
const m = (months: number) => Math.round(months * DAYS_PER_MONTH);

/** Fake products for testing the screens. Ages loosely follow a common pattern; never use them on a child. */
const VACCINES = [
  {
    name: "Demo Hexa",
    programme: "PRIVATE" as const,
    diseases: ["diphtheria", "tetanus", "pertussis", "polio", "hib", "hepatitis-b"],
    doses: [
      { recommendedAgeDays: m(2), minAgeDays: 42, minGapDays: null, maxAgeDays: m(24) },
      { recommendedAgeDays: m(4), minAgeDays: 70, minGapDays: 28, maxAgeDays: null },
      { recommendedAgeDays: m(6), minAgeDays: 98, minGapDays: 28, maxAgeDays: null },
    ],
  },
  {
    name: "Demo Rota",
    programme: "PRIVATE" as const,
    diseases: ["rotavirus"],
    doses: [
      { recommendedAgeDays: m(2), minAgeDays: 42, minGapDays: null, maxAgeDays: 105 },
      { recommendedAgeDays: m(4), minAgeDays: 70, minGapDays: 28, maxAgeDays: 240 },
    ],
  },
  {
    name: "Demo MMR",
    programme: "GOVERNMENT" as const,
    diseases: ["measles", "mumps", "rubella"],
    doses: [
      { recommendedAgeDays: m(12), minAgeDays: m(12), minGapDays: null, maxAgeDays: null },
      { recommendedAgeDays: m(18), minAgeDays: m(13), minGapDays: 28, maxAgeDays: null },
    ],
  },
];

const DISEASES: Record<string, [string, string]> = {
  diphtheria: ["Diphtheria", "الدفتيريا"],
  tetanus: ["Tetanus", "التيتانوس"],
  pertussis: ["Whooping cough", "السعال الديكي"],
  polio: ["Polio", "شلل الأطفال"],
  hib: ["Hib", "المستدمية النزلية"],
  "hepatitis-b": ["Hepatitis B", "الالتهاب الكبدي ب"],
  rotavirus: ["Rotavirus", "الروتا"],
  measles: ["Measles", "الحصبة"],
  mumps: ["Mumps", "النكاف"],
  rubella: ["Rubella", "الحصبة الألمانية"],
};

export type Catalogue = {
  branches: Record<string, number>;
  visitTypes: { consultation: number; urgent: number };
  medicines: Record<string, { id: number; groupId: number }>;
  vaccines: Record<string, number>;
  expenseCategories: number[];
};

async function branchesAndPrices(tx: Tx) {
  const branches: Record<string, number> = {};
  for (const [i, b] of BRANCHES.entries()) {
    const address = { addressEn: `${b.nameEn} branch, demo address`, addressAr: `فرع ${b.nameAr}، عنوان تجريبي` };
    const row = await tx.branch.create({
      data: { ...b, ...address, governmentVaccineFeePiastres: (50 + i * 10) * EGP, followUpFeePiastres: 300 * EGP },
    });
    branches[b.code] = row.id;
  }
  const consultation = await tx.visitType.create({ data: { nameEn: "Consultation", nameAr: "كشف" } });
  const urgent = await tx.visitType.create({ data: { nameEn: "Urgent", nameAr: "كشف مستعجل", urgent: true } });
  for (const [i, branchId] of Object.values(branches).entries()) {
    await tx.visitFee.createMany({
      data: [
        { branchId, visitTypeId: consultation.id, amountPiastres: (500 + i * 50) * EGP },
        { branchId, visitTypeId: urgent.id, amountPiastres: (700 + i * 50) * EGP },
      ],
    });
  }
  return { branches, visitTypes: { consultation: consultation.id, urgent: urgent.id } };
}

type DemoMedicine = {
  key: string;
  genericName: string;
  tradeName: string;
  nameAr: string;
  strength: string;
  group: string;
  form: "SYRUP" | "DROPS" | "TABLET" | "SUPPOSITORY" | "OTHER";
  mg?: number;
  ml?: number;
  /** Per kg per day (medicines.md 10). */
  perKgDay?: number;
  single?: number;
  daily?: number;
  fixedDose?: string;
  times: number;
  days?: number;
  noteAr?: string;
  active?: boolean;
};

// Invented trade names and numbers for the demo only (see the header).
const MEDICINES: DemoMedicine[] = [
  {
    key: "para",
    genericName: "Paracetamol",
    tradeName: "Demo-Para",
    nameAr: "ديمو بارا",
    strength: "120 mg / 5 ml",
    group: "Analgesics",
    form: "SYRUP",
    mg: 120,
    ml: 5,
    perKgDay: 60,
    single: 500,
    daily: 2000,
    times: 4,
    days: 3,
  },
  {
    key: "paraDrops",
    genericName: "Paracetamol",
    tradeName: "Demo-Para Drops",
    nameAr: "ديمو بارا نقط",
    strength: "100 mg / 1 ml",
    group: "Analgesics",
    form: "DROPS",
    mg: 100,
    ml: 1,
    perKgDay: 60,
    single: 500,
    daily: 2000,
    times: 4,
    days: 3,
  },
  {
    key: "paraSupp",
    genericName: "Paracetamol",
    tradeName: "Demo-Para Supp",
    nameAr: "ديمو بارا لبوس",
    strength: "125 mg",
    group: "Analgesics",
    form: "SUPPOSITORY",
    mg: 125,
    perKgDay: 60,
    single: 500,
    daily: 2000,
    times: 3,
  },
  {
    key: "amox",
    genericName: "Amoxicillin",
    tradeName: "Demo-Amox",
    nameAr: "ديمو أموكس",
    strength: "250 mg / 5 ml",
    group: "Penicillins",
    form: "SYRUP",
    mg: 250,
    ml: 5,
    perKgDay: 50,
    single: 500,
    daily: 1500,
    times: 2,
    days: 7,
    noteAr: "يرج جيدًا قبل الاستعمال، ويحفظ في الثلاجة",
  },
  {
    key: "cetir",
    genericName: "Cetirizine",
    tradeName: "Demo-Cetri",
    nameAr: "ديمو سيتري",
    strength: "5 mg / 5 ml",
    group: "Antihistamines",
    form: "SYRUP",
    mg: 5,
    ml: 5,
    perKgDay: 0.25,
    single: 5,
    daily: 10,
    times: 1,
    days: 5,
    noteAr: "مساءً قبل النوم",
  },
  {
    key: "ibuTab",
    genericName: "Ibuprofen",
    tradeName: "Demo-Ibu Tabs",
    nameAr: "ديمو إيبو أقراص",
    strength: "200 mg",
    group: "Analgesics",
    form: "TABLET",
    mg: 200,
    perKgDay: 30,
    single: 400,
    daily: 1200,
    times: 3,
    days: 3,
    noteAr: "بعد الأكل",
  },
  {
    key: "ors",
    genericName: "Oral rehydration salts",
    tradeName: "Demo-ORS",
    nameAr: "ديمو محلول",
    strength: "1 sachet",
    group: "Rehydration",
    form: "OTHER",
    fixedDose: "1 sachet in 200 ml water",
    times: 3,
    noteAr: "رشفات صغيرة بعد كل مرة إسهال",
  },
  {
    key: "oldCough",
    genericName: "Demo cough syrup",
    tradeName: "Demo-Cough",
    nameAr: "ديمو كحة",
    strength: "15 mg / 5 ml",
    group: "Antihistamines",
    form: "SYRUP",
    mg: 15,
    ml: 5,
    perKgDay: 1,
    single: 15,
    daily: 45,
    times: 3,
    days: 5,
    active: false,
  },
];

/** The fields added with the dose rules (medicines.md 9, 10). */
function ruleFields(x: DemoMedicine) {
  return {
    nameAr: x.nameAr,
    form: x.form,
    strengthMg: x.mg ?? null,
    strengthMl: x.ml ?? null,
    dropsPerMl: x.form === "DROPS" ? 20 : null,
    dosePerKgDayMg: x.perKgDay ?? null,
    maxSingleDoseMg: x.single ?? null,
    maxDailyDoseMg: x.daily ?? null,
    fixedDose: x.fixedDose ?? null,
    timesPerDay: x.times,
    durationDays: x.days ?? null,
    usageNoteAr: x.noteAr ?? null,
  };
}

/**
 * Demo medicines loaded before 2026-12-12 have no form or dose rule, so the prescription picker hides them.
 * Fills in the demo ones only (matched by their invented trade name); returns how many changed.
 */
export async function completeDemoMedicines(tx: Tx): Promise<number> {
  let changed = 0;
  for (const x of MEDICINES) {
    const where = { tradeName: x.tradeName, strength: x.strength, form: null };
    changed += (await tx.medicine.updateMany({ where, data: ruleFields(x) })).count;
  }
  return changed;
}

async function medicines(tx: Tx) {
  const groups: Record<string, number> = {};
  for (const name of new Set(MEDICINES.map((m) => m.group))) {
    groups[name] = (await tx.medicineGroup.create({ data: { name } })).id;
  }
  const out: Record<string, { id: number; groupId: number }> = {};
  for (const x of MEDICINES) {
    const groupId = groups[x.group]!;
    const row = await tx.medicine.create({
      data: {
        genericName: x.genericName,
        tradeName: x.tradeName,
        strength: x.strength,
        groupId,
        ...ruleFields(x),
        active: x.active ?? true,
      },
    });
    out[x.key] = { id: row.id, groupId };
  }
  return out;
}

async function vaccines(tx: Tx, branches: Record<string, number>) {
  const diseaseIds: Record<string, number> = {};
  for (const [code, [nameEn, nameAr]] of Object.entries(DISEASES)) {
    diseaseIds[code] = (await tx.disease.create({ data: { code, nameEn, nameAr } })).id;
  }
  const out: Record<string, number> = {};
  for (const v of VACCINES) {
    const notes = {
      parentNoteEn: "Demo note: mild fever for a day is common.",
      parentNoteAr: "ملاحظة تجريبية: سخونية خفيفة ليوم شائعة.",
    };
    const product = await tx.vaccineProduct.create({ data: { name: v.name, programme: v.programme, ...notes } });
    out[v.name] = product.id;
    await tx.productDisease.createMany({
      data: v.diseases.map((d) => ({ productId: product.id, diseaseId: diseaseIds[d]! })),
    });
    await tx.doseRule.createMany({ data: v.doses.map((d, i) => ({ ...d, productId: product.id, doseNumber: i + 1 })) });
    if (v.programme === "PRIVATE") {
      const prices = Object.values(branches).map((branchId, i) => ({
        branchId,
        productId: product.id,
        amountPiastres: (900 + i * 25) * EGP,
      }));
      await tx.vaccinePrice.createMany({ data: prices });
    }
  }
  return out;
}

/** Invented titles and contacts: the doctor types the real ones in the app (visits.md 16). */
async function letterhead(tx: Tx) {
  await tx.letterhead.create({
    data: {
      nameAr: "د/ صموئيل",
      nameEn: "Dr. Samuel",
      titles: "طبيب أطفال (بيانات تجريبية)\nعيادة تجريبية",
      contacts: BRANCHES.map((b) => `فرع ${b.nameAr}: عنوان تجريبي`).join("\n"),
      whatsappPhone: BRANCHES[0]!.whatsappPhone,
    },
  });
}

export async function createCatalogue(tx: Tx): Promise<Catalogue> {
  const { branches, visitTypes } = await branchesAndPrices(tx);
  await letterhead(tx);
  const expenseCategories = [];
  for (const name of ["Rent", "Medical supplies", "Cleaning", "Salaries"]) {
    expenseCategories.push((await tx.expenseCategory.create({ data: { name } })).id);
  }
  return {
    branches,
    visitTypes,
    medicines: await medicines(tx),
    vaccines: await vaccines(tx, branches),
    expenseCategories,
  };
}
