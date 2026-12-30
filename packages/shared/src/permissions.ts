// Who may do what (docs/rules/roles.md, finance.md, visits.md, vaccinations.md). Pure data, so the web and
// mobile apps hide what a role cannot do, and the API gates each route with the same table.
// A guardian's capabilities hold only for the children linked to her: that scope lives in each query.

export const ROLES = ["DOCTOR", "RECEPTIONIST", "GUARDIAN"] as const;
export type Role = (typeof ROLES)[number];

const D = "DOCTOR";
const R = "RECEPTIONIST";
const G = "GUARDIAN";

/** Every capability with the roles that hold it. The permission-matrix test pins this table. */
export const CAPABILITIES = {
  /** Find a child and see name, age, branch and guardians. Guardians: own children only. */
  "child.read": [D, R, G],
  /** The doctor registers and checks in too; only the receptionist invites (roles.md 2; Karen, 2026-12-30). */
  "child.register": [D, R],
  "child.editProfile": [D],
  "guardian.invite": [R],
  "guardian.sendResetCode": [R],
  "guardian.close": [R],
  /** A parent fills in the other parent's mobile number for her own child (roles.md 9). */
  "parentPhones.set": [G],
  /** Allergies, chronic diseases, first foods. Guardians see their own children's, read only. */
  "medical.read": [D, G],
  "medical.write": [D],
  /** Growth chart: the doctor sees percentiles, guardians see curves only (growth.md). */
  "growth.read": [D, G],
  "foods.tick": [G],
  "visit.open": [D, R],
  "visit.readClinical": [D],
  "visit.writeClinical": [D],
  /** Shared comments and final documents of a guardian's own children. */
  "visit.readShared": [G],
  /** A final prescription or school report: the doctor prints it, guardians read their own (visits.md 6). */
  "document.print": [D, G],
  /** The doctor's name, titles, contacts and logos on every prescription (visits.md 16). */
  "letterhead.edit": [D],
  "medicine.manage": [D],
  "vaccine.manageProducts": [D],
  "vaccine.planChild": [D],
  "vaccine.verifyDose": [D],
  "vaccine.readTimeline": [D, R, G],
  "vaccine.reportDose": [G],
  "price.set": [D],
  "branch.settings": [D],
  /** The bill of the visit she checks out, with a discount and reason; never totals. */
  "bill.collect": [R],
  "expense.record": [D, R],
  "expense.manageCategories": [D],
  "finance.report": [D],
  "reminder.dailyList": [R],
  /** Her own children's due-soon list (vaccines and follow-ups). */
  "reminder.dueSoon": [G],
  /** Her reminder channels: push on her browsers, email (vaccinations.md 7). */
  "reminder.settings": [G],
} as const satisfies Record<string, readonly Role[]>;

export type Capability = keyof typeof CAPABILITIES;

export function can(role: Role, capability: Capability): boolean {
  return (CAPABILITIES[capability] as readonly Role[]).includes(role);
}
