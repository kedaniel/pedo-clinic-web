import { Router } from "express";
import {
  addAllergyRequestSchema,
  addChronicRequestSchema,
  childProfileSchema,
  foodCodeSchema,
  foodTickRequestSchema,
  growthSchema,
  parentPhonesSchema,
  reportDoseRequestSchema,
  setParentPhonesRequestSchema,
  type ChildDirectory,
  type ChildProfile,
  type ChildSummary,
  type Growth,
  type ParentPhones,
  type RecentChildren,
  type SharedVisits,
  type VaccineTimeline,
} from "@pedo/shared";
import { authOf } from "../lib/auth/require-auth.ts";
import { tickFood, untickFood } from "../lib/children/foods.ts";
import { readParentPhones, setParentPhones } from "../lib/children/parent-phones.ts";
import { addAllergy, addChronic, removeAllergy, removeChronic } from "../lib/children/medical.ts";
import { clinicToday } from "../lib/days.ts";
import { idParam, notFound, parseOr400 } from "../lib/http/helpers.ts";
import { noContent, ok } from "../lib/http/respond.ts";
import { requireCapability } from "../lib/permissions/gates.ts";
import { childDirectory, recentChildren } from "../lib/queries/child-directory.ts";
import { childInScope, findChildProfile, listChildren } from "../lib/queries/children.ts";
import { findGrowth } from "../lib/queries/growth.ts";
import { listSharedVisits } from "../lib/queries/shared-visits.ts";
import { findVaccineTimeline } from "../lib/queries/vaccines.ts";
import { reportDose } from "../lib/vaccines/report-dose.ts";

export const childrenRouter = Router();

childrenRouter.get("/children", ...requireCapability("child.read"), async (req, res) => {
  const text = typeof req.query.q === "string" ? req.query.q.slice(0, 50) : "";
  ok<{ today: string; children: ChildSummary[] }>(res, {
    today: clinicToday(),
    children: await listChildren(authOf(res), text),
  });
});

/** The staff Children page: everyone A to Z, 50 at a time, narrowed by a search (Karen, 2026-12-11). */
childrenRouter.get("/children-directory", ...requireCapability("child.read"), async (req, res) => {
  const text = typeof req.query.q === "string" ? req.query.q.slice(0, 50) : "";
  const skip = Math.min(Math.max(Number(req.query.skip) || 0, 0), 100_000);
  ok<ChildDirectory>(res, { today: clinicToday(), ...(await childDirectory(authOf(res), text, skip)) });
});

/** The staff Children page's top: children seen today and in the last two weeks. */
childrenRouter.get("/children-recent", ...requireCapability("child.read"), async (_req, res) => {
  const today = clinicToday();
  ok<RecentChildren>(res, { today, children: await recentChildren(authOf(res), today) });
});

childrenRouter.get("/children/:id", ...requireCapability("child.read"), async (req, res) => {
  const profile = await findChildProfile(authOf(res), idParam(req), clinicToday());
  if (!profile) throw notFound("Child");
  ok<ChildProfile>(res, childProfileSchema.parse(profile));
});

childrenRouter.put("/children/:id/foods/:foodCode", ...requireCapability("foods.tick"), async (req, res) => {
  const foodCode = parseOr400(foodCodeSchema, req.params.foodCode);
  const body = parseOr400(foodTickRequestSchema, req.body);
  await tickFood(authOf(res), idParam(req), foodCode, body.triedOn, clinicToday());
  noContent(res);
});

childrenRouter.delete("/children/:id/foods/:foodCode", ...requireCapability("foods.tick"), async (req, res) => {
  await untickFood(authOf(res), idParam(req), parseOr400(foodCodeSchema, req.params.foodCode));
  noContent(res);
});

childrenRouter.get("/children/:id/parent-phones", ...requireCapability("child.read"), async (req, res) => {
  ok<ParentPhones>(res, parentPhonesSchema.parse(await readParentPhones(authOf(res), idParam(req))));
});

childrenRouter.put("/children/:id/parent-phones", ...requireCapability("parentPhones.set"), async (req, res) => {
  const body = parseOr400(setParentPhonesRequestSchema, req.body);
  await setParentPhones(authOf(res), idParam(req), body);
  noContent(res);
});

childrenRouter.get("/children/:id/growth", ...requireCapability("growth.read"), async (req, res) => {
  const growth = await findGrowth(authOf(res), idParam(req));
  if (!growth) throw notFound("Child");
  ok<Growth>(res, growthSchema.parse(growth));
});

childrenRouter.get("/children/:id/shared-visits", ...requireCapability("visit.readShared"), async (req, res) => {
  const id = idParam(req);
  if (!(await childInScope(authOf(res), id))) throw notFound("Child");
  ok<SharedVisits>(res, await listSharedVisits(authOf(res), id));
});

childrenRouter.get("/children/:id/vaccines", ...requireCapability("vaccine.readTimeline"), async (req, res) => {
  const timeline = await findVaccineTimeline(authOf(res), idParam(req), clinicToday());
  if (!timeline) throw notFound("Child");
  ok<VaccineTimeline>(res, timeline);
});

childrenRouter.post("/children/:id/vaccine-reports", ...requireCapability("vaccine.reportDose"), async (req, res) => {
  const body = parseOr400(reportDoseRequestSchema, req.body);
  const id = await reportDose(authOf(res), idParam(req), body, clinicToday());
  ok(res, { id }, 201);
});

childrenRouter.post("/children/:id/allergies", ...requireCapability("medical.write"), async (req, res) => {
  const body = parseOr400(addAllergyRequestSchema, req.body);
  ok(res, { id: await addAllergy(authOf(res).userId, idParam(req), body) }, 201);
});

childrenRouter.delete("/children/:id/allergies/:itemId", ...requireCapability("medical.write"), async (req, res) => {
  await removeAllergy(idParam(req), idParam(req, "itemId"));
  noContent(res);
});

childrenRouter.post("/children/:id/chronic", ...requireCapability("medical.write"), async (req, res) => {
  const body = parseOr400(addChronicRequestSchema, req.body);
  ok(res, { id: await addChronic(authOf(res).userId, idParam(req), body.name) }, 201);
});

childrenRouter.delete("/children/:id/chronic/:itemId", ...requireCapability("medical.write"), async (req, res) => {
  await removeChronic(idParam(req), idParam(req, "itemId"));
  noContent(res);
});
