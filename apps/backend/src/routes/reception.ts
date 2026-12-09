// The receptionist's screens (plan C): register a child, invite guardians, reset codes, close an account,
// check-in, the bill she collects, her own expenses today, and the daily call list. Codes are returned once for
// her to send by WhatsApp from the clinic phone; they are never stored in clear (roles.md 5-6).
import { Router } from "express";
import {
  checkInRequestSchema,
  collectRequestSchema,
  inviteRequestSchema,
  registerChildRequestSchema,
  type Bill,
  type CallList,
  type ChildGuardians,
  type Desk,
  type MyExpenses,
} from "@pedo/shared";
import { closeGuardian, createGuardianResetCode, inviteGuardian } from "../lib/accounts/guardians.ts";
import { authOf } from "../lib/auth/require-auth.ts";
import { clinicToday } from "../lib/days.ts";
import { listMyExpensesToday } from "../lib/finance/expenses.ts";
import { idParam, notFound, parseOr400 } from "../lib/http/helpers.ts";
import { noContent, ok } from "../lib/http/respond.ts";
import { requireCapability } from "../lib/permissions/gates.ts";
import { readCallList } from "../lib/reception/call-list.ts";
import { listGuardians, registerChild } from "../lib/reception/children.ts";
import { checkIn, collectBill, readBill, readDesk } from "../lib/reception/desk.ts";

export const receptionRouter = Router();

receptionRouter.post("/children", ...requireCapability("child.register"), async (req, res) => {
  const input = parseOr400(registerChildRequestSchema, req.body);
  ok(res, { id: await registerChild(authOf(res).userId, input, clinicToday()) }, 201);
});

receptionRouter.get("/children/:id/guardians", ...requireCapability("guardian.invite"), async (req, res) => {
  const result = await listGuardians(idParam(req), new Date());
  if (!result) throw notFound("Child");
  ok<ChildGuardians>(res, result);
});

receptionRouter.post("/children/:id/guardians", ...requireCapability("guardian.invite"), async (req, res) => {
  const childId = idParam(req);
  const input = parseOr400(inviteRequestSchema, req.body);
  if (!(await listGuardians(childId, new Date()))) throw notFound("Child");
  ok(res, await inviteGuardian({ childId, ...input }), 201);
});

receptionRouter.post("/guardians/:id/reset-code", ...requireCapability("guardian.sendResetCode"), async (req, res) => {
  ok(res, { guardianId: idParam(req), code: await createGuardianResetCode(idParam(req)) }, 201);
});

receptionRouter.post("/guardians/:id/close", ...requireCapability("guardian.close"), async (req, res) => {
  await closeGuardian(idParam(req));
  noContent(res);
});

receptionRouter.get("/desk", ...requireCapability("visit.open"), async (_req, res) => {
  ok<Desk>(res, await readDesk(clinicToday()));
});

receptionRouter.post("/visits", ...requireCapability("visit.open"), async (req, res) => {
  const input = parseOr400(checkInRequestSchema, req.body);
  ok(res, { id: await checkIn(authOf(res).userId, input, clinicToday()) }, 201);
});

receptionRouter.get("/visits/:id/bill", ...requireCapability("bill.collect"), async (req, res) => {
  ok<Bill>(res, await readBill(idParam(req)));
});

receptionRouter.post("/visits/:id/bill/collect", ...requireCapability("bill.collect"), async (req, res) => {
  await collectBill(authOf(res).userId, idParam(req), parseOr400(collectRequestSchema, req.body), new Date());
  noContent(res);
});

receptionRouter.get("/expenses/mine", ...requireCapability("expense.record"), async (_req, res) => {
  ok<MyExpenses>(res, await listMyExpensesToday(authOf(res).userId, clinicToday()));
});

receptionRouter.get("/call-list", ...requireCapability("reminder.dailyList"), async (_req, res) => {
  ok<CallList>(res, await readCallList(clinicToday()));
});
