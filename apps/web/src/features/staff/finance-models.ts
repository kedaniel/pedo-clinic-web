// Pure models for the doctor's money screens (plan B6). No React, no fetch: tested with node --test.

/** Piastres from pounds as typed ("500", "75.5", Arabic digits and comma included); null when not money. */
export function piastresOf(typed: string): number | null {
  const text = typed
    .trim()
    .replace(/[,٫]/, ".")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(text)) return null;
  return Math.round(Number(text) * 100);
}

/** Pounds for an input box: "500", "75.5". */
export function poundsOf(piastres: number): string {
  return String(piastres / 100);
}

export type RangePreset = "today" | "month" | "lastMonth";

/** The clinic days a preset covers, ending today at most. */
export function rangeOf(preset: RangePreset, today: string): { from: string; to: string } {
  if (preset === "today") return { from: today, to: today };
  const [y, m] = today.split("-").map(Number) as [number, number];
  if (preset === "month") return { from: `${today.slice(0, 7)}-01`, to: today };
  const first = new Date(Date.UTC(y, m - 2, 1));
  const last = new Date(Date.UTC(y, m - 1, 0));
  return { from: first.toISOString().slice(0, 10), to: last.toISOString().slice(0, 10) };
}

/** Today on this device, as YYYY-MM-DD. The clinic and its staff share one time zone. */
export function localToday(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

type PriceGrid = {
  branches: { id: number; governmentVaccineFeePiastres: number; followUpFeePiastres: number | null }[];
  visitTypes: { id: number }[];
  products: { id: number; programme: "GOVERNMENT" | "PRIVATE" }[];
  visitFees: { branchId: number; visitTypeId: number; amountPiastres: number }[];
  vaccinePrices: { branchId: number; productId: number; amountPiastres: number }[];
};

/** Cell keys of the price grid: a visit fee, a private vaccine price, or a branch's follow-up or government-vaccine fee. */
export const priceKey = {
  fee: (branchId: number, visitTypeId: number) => `fee:${branchId}:${visitTypeId}`,
  vaccine: (branchId: number, productId: number) => `vax:${branchId}:${productId}`,
  followUp: (branchId: number) => `follow:${branchId}`,
  government: (branchId: number) => `gov:${branchId}`,
};

/** The grid as text in pounds; a price not set yet is an empty box. */
export function priceDraftOf(p: PriceGrid): Record<string, string> {
  const draft: Record<string, string> = {};
  for (const f of p.visitFees) draft[priceKey.fee(f.branchId, f.visitTypeId)] = poundsOf(f.amountPiastres);
  for (const v of p.vaccinePrices) draft[priceKey.vaccine(v.branchId, v.productId)] = poundsOf(v.amountPiastres);
  for (const b of p.branches) draft[priceKey.government(b.id)] = poundsOf(b.governmentVaccineFeePiastres);
  for (const b of p.branches)
    if (b.followUpFeePiastres !== null) draft[priceKey.followUp(b.id)] = poundsOf(b.followUpFeePiastres);
  return draft;
}

/** The request saving every cell (empty removes a price, the government fee empties to 0), or null if any is bad. */
export function pricesRequestOf(p: PriceGrid, draft: Record<string, string>) {
  let bad = false;
  const amount = (key: string): number | null => {
    const text = (draft[key] ?? "").trim();
    if (text === "") return null;
    const value = piastresOf(text);
    if (value === null) bad = true;
    return value;
  };
  const visitFees = p.branches.flatMap((b) =>
    p.visitTypes.map((v) => ({ branchId: b.id, visitTypeId: v.id, amountPiastres: amount(priceKey.fee(b.id, v.id)) })),
  );
  const vaccinePrices = p.branches.flatMap((b) =>
    p.products
      .filter((v) => v.programme === "PRIVATE")
      .map((v) => ({ branchId: b.id, productId: v.id, amountPiastres: amount(priceKey.vaccine(b.id, v.id)) })),
  );
  const followUpFees = p.branches.map((b) => ({ branchId: b.id, amountPiastres: amount(priceKey.followUp(b.id)) }));
  const governmentFees = p.branches.map((b) => ({
    branchId: b.id,
    amountPiastres: amount(priceKey.government(b.id)) ?? 0,
  }));
  return bad ? null : { visitFees, vaccinePrices, followUpFees, governmentFees };
}
