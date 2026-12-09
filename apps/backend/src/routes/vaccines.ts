// The doctor's vaccine screens (plan B5): the catalogue of products and rules, a child's plan and timeline,
// overrides, doses given at a visit, and reviewing guardians' reports (docs/rules/vaccinations.md 1-5).
import { Router } from "express";
import {
  diseaseRequestSchema,
  giveDoseRequestSchema,
  overrideRequestSchema,
  productRequestSchema,
  reviewDoseRequestSchema,
  vaccinePlanRequestSchema,
  type ChildVaccinePlan,
  type VaccineCatalogue,
} from "@pedo/shared";
import { authOf } from "../lib/auth/require-auth.ts";
import { clinicToday } from "../lib/days.ts";
import { idParam, notFound, parseOr400 } from "../lib/http/helpers.ts";
import { noContent, ok } from "../lib/http/respond.ts";
import { requireCapability } from "../lib/permissions/gates.ts";
import { createDisease, readCatalogue, saveProduct } from "../lib/vaccines/catalogue.ts";
import { giveDose, readChildPlan, reviewDose, setChildPlan, setOverride } from "../lib/vaccines/child-plan.ts";

export const vaccinesRouter = Router();
const manage = requireCapability("vaccine.manageProducts");
const plan = requireCapability("vaccine.planChild");

vaccinesRouter.get("/vaccine-catalogue", ...manage, async (_req, res) => {
  ok<VaccineCatalogue>(res, await readCatalogue());
});

vaccinesRouter.post("/diseases", ...manage, async (req, res) => {
  ok(res, { id: await createDisease(parseOr400(diseaseRequestSchema, req.body)) }, 201);
});

vaccinesRouter.post("/vaccine-products", ...manage, async (req, res) => {
  ok(res, { id: await saveProduct(null, parseOr400(productRequestSchema, req.body)) }, 201);
});

vaccinesRouter.put("/vaccine-products/:id", ...manage, async (req, res) => {
  await saveProduct(idParam(req), parseOr400(productRequestSchema, req.body));
  noContent(res);
});

vaccinesRouter.get("/children/:id/vaccine-plan", ...plan, async (req, res) => {
  const result = await readChildPlan(idParam(req), clinicToday());
  if (!result) throw notFound("Child");
  ok<ChildVaccinePlan>(res, result);
});

vaccinesRouter.put("/children/:id/vaccine-plan", ...plan, async (req, res) => {
  await setChildPlan(idParam(req), parseOr400(vaccinePlanRequestSchema, req.body).productIds);
  noContent(res);
});

vaccinesRouter.put("/children/:id/vaccine-overrides", ...plan, async (req, res) => {
  await setOverride(authOf(res).userId, idParam(req), parseOr400(overrideRequestSchema, req.body));
  noContent(res);
});

vaccinesRouter.post("/visits/:id/vaccine-doses", ...requireCapability("vaccine.verifyDose"), async (req, res) => {
  const body = parseOr400(giveDoseRequestSchema, req.body);
  ok(res, { id: await giveDose(authOf(res).userId, idParam(req), body) }, 201);
});

vaccinesRouter.patch("/vaccine-doses/:id", ...requireCapability("vaccine.verifyDose"), async (req, res) => {
  await reviewDose(authOf(res).userId, idParam(req), parseOr400(reviewDoseRequestSchema, req.body), clinicToday());
  noContent(res);
});
