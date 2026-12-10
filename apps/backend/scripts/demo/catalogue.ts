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
      data: { ...b, ...address, governmentVaccineFeePiastres: (50 + i * 10) * EGP },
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

const MEDICINES = [
  {
    key: "para",
    genericName: "Paracetamol",
    tradeName: "Demo-Para",
    strength: "120 mg / 5 ml",
    group: "Analgesics",
    perKg: 15,
    single: 500,
    daily: 2000,
  },
  {
    key: "amox",
    genericName: "Amoxicillin",
    tradeName: "Demo-Amox",
    strength: "250 mg / 5 ml",
    group: "Penicillins",
    perKg: 25,
    single: 500,
    daily: 1500,
  },
  {
    key: "cetir",
    genericName: "Cetirizine",
    tradeName: "Demo-Cetri",
    strength: "5 mg / 5 ml",
    group: "Antihistamines",
    perKg: 0.25,
    single: 5,
    daily: 10,
  },
];

async function medicines(tx: Tx) {
  const groups: Record<string, number> = {};
  for (const name of ["Penicillins", "Analgesics", "Antihistamines"]) {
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
        dosePerKgMg: x.perKg,
        maxSingleDoseMg: x.single,
        maxDailyDoseMg: x.daily,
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

export async function createCatalogue(tx: Tx): Promise<Catalogue> {
  const { branches, visitTypes } = await branchesAndPrices(tx);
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
