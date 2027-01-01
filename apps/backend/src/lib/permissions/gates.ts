// Route gates. A gate is "public", "signedIn", or a capability from the shared table (packages/shared
// permissions.ts), which the web and mobile apps read too. A guardian's capability covers only her own children:
// that part lives in the query (scope.ts). tests/unit/permission-matrix.test.ts checks this file and the table.
import type { RequestHandler } from "express";
import { can, ErrorCode, type Capability } from "@pedo/shared";
import { authOf, requireAuth } from "../auth/require-auth.ts";
import { ApiError } from "../http/api-error.ts";

type Gate = "public" | "signedIn" | Capability;

/** Every route the API serves, with its gate. A route missing here fails the permission-matrix test. */
export const ROUTE_GATES: Record<string, Gate> = {
  "GET /health": "public",
  "POST /auth/login": "public",
  "POST /auth/refresh": "public",
  "POST /auth/logout": "public",
  "POST /auth/logout-all": "signedIn",
  "POST /auth/invites/accept": "public",
  "POST /auth/password-reset/confirm": "public",
  "GET /me": "signedIn",
  "PATCH /me": "signedIn",
  "GET /me/due-soon": "reminder.dueSoon",
  "GET /me/reminders": "reminder.settings",
  "PUT /me/reminders/email": "reminder.settings",
  "POST /me/push-subscriptions": "reminder.settings",
  "DELETE /me/push-subscriptions": "reminder.settings",
  "POST /jobs/run": "public",
  "GET /children": "child.read",
  "GET /children/:id": "child.read",
  "GET /children-directory": "child.read",
  "GET /children-recent": "child.read",
  "PUT /children/:id/foods/:foodCode": "foods.tick",
  "DELETE /children/:id/foods/:foodCode": "foods.tick",
  "GET /children/:id/shared-visits": "visit.readShared",
  "GET /children/:id/vaccines": "vaccine.readTimeline",
  "POST /children/:id/vaccine-reports": "vaccine.reportDose",
  "GET /documents/:id": "document.print",
  "GET /visits/:id/documents": "visit.readClinical",
  "POST /visits/:id/documents": "visit.writeClinical",
  "PUT /documents/:id": "visit.writeClinical",
  "POST /documents/:id/send": "visit.writeClinical",
  "GET /letterhead": "document.print",
  "PUT /letterhead": "letterhead.edit",
  "GET /vaccine-catalogue": "vaccine.manageProducts",
  "POST /diseases": "vaccine.manageProducts",
  "POST /vaccine-products": "vaccine.manageProducts",
  "PUT /vaccine-products/:id": "vaccine.manageProducts",
  "GET /children/:id/vaccine-plan": "vaccine.planChild",
  "PUT /children/:id/vaccine-plan": "vaccine.planChild",
  "PUT /children/:id/vaccine-overrides": "vaccine.planChild",
  "POST /visits/:id/vaccine-doses": "vaccine.verifyDose",
  "PATCH /vaccine-doses/:id": "vaccine.verifyDose",
  "GET /prices": "price.set",
  "PUT /prices": "price.set",
  "POST /visit-types": "price.set",
  "GET /expense-categories": "expense.record",
  "POST /expense-categories": "expense.manageCategories",
  "PUT /expense-categories/:id": "expense.manageCategories",
  "POST /expenses": "expense.record",
  "GET /expenses": "finance.report",
  "DELETE /expenses/:id": "finance.report",
  "GET /finance/report": "finance.report",
  "POST /children": "child.register",
  "GET /children/:id/parent-phones": "child.read",
  "GET /children/:id/growth": "growth.read",
  "PUT /children/:id/parent-phones": "parentPhones.set",
  "GET /children/:id/guardians": "guardian.invite",
  "POST /children/:id/guardians": "guardian.invite",
  "POST /guardians/:id/reset-code": "guardian.sendResetCode",
  "POST /guardians/:id/close": "guardian.close",
  "GET /desk": "visit.open",
  "POST /visits": "visit.open",
  "GET /visits/:id/bill": "bill.collect",
  "POST /visits/:id/bill/collect": "bill.collect",
  "POST /visits/:id/call-in": "visit.writeClinical",
  "POST /visits/:id/finish": "visit.writeClinical",
  "GET /expenses/mine": "expense.record",
  "GET /call-list": "reminder.dailyList",
  "POST /children/:id/allergies": "medical.write",
  "DELETE /children/:id/allergies/:itemId": "medical.write",
  "POST /children/:id/chronic": "medical.write",
  "DELETE /children/:id/chronic/:itemId": "medical.write",
  "GET /queue": "visit.readClinical",
  "GET /medicines": "medicine.manage",
  "POST /medicines": "medicine.manage",
  "PUT /medicines/:id": "medicine.manage",
  "PUT /medicines/:id/active": "medicine.manage",
  "POST /medicines/import": "medicine.manage",
  "GET /children/:id/visits": "visit.readClinical",
  "GET /visits/:id": "visit.readClinical",
  "PATCH /visits/:id": "visit.writeClinical",
  "POST /visits/:id/diagnosis-corrections": "visit.writeClinical",
  "POST /visits/:id/comments": "visit.writeClinical",
  "PATCH /comments/:id": "visit.writeClinical",
};

/** Signed in and holding the capability; otherwise 401 or 403 in the error envelope. */
export function requireCapability(capability: Capability): RequestHandler[] {
  const check: RequestHandler = (_req, res, next) => {
    if (!can(authOf(res).role, capability)) throw new ApiError(ErrorCode.FORBIDDEN, "You cannot do this.");
    next();
  };
  return [requireAuth, check];
}
