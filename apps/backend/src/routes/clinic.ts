// Staff-wide reads and settings that are not about one child: today's queue and the medicines list.
import { Router } from "express";
import {
  importRequestSchema,
  medicineActiveRequestSchema,
  medicineInputSchema,
  type ImportResult,
  type MedicineList,
  type Queue,
} from "@pedo/shared";
import { clinicToday } from "../lib/days.ts";
import { idParam, parseOr400 } from "../lib/http/helpers.ts";
import { noContent, ok } from "../lib/http/respond.ts";
import { createMedicine, importMedicines, setMedicineActive, updateMedicine } from "../lib/medicines/manage.ts";
import { requireCapability } from "../lib/permissions/gates.ts";
import { searchMedicines, type MedicineScope } from "../lib/queries/medicines.ts";
import { listBranches, listQueue } from "../lib/queries/queue.ts";

export const clinicRouter = Router();

clinicRouter.get("/queue", ...requireCapability("visit.readClinical"), async (_req, res) => {
  const today = clinicToday();
  ok<Queue>(res, { today, branches: await listBranches(), visits: await listQueue(today) });
});

clinicRouter.get("/medicines", ...requireCapability("medicine.manage"), async (req, res) => {
  const text = typeof req.query.q === "string" ? req.query.q.slice(0, 50) : "";
  // The picker by default; the managed list asks for its active or inactive medicines (medicines.md 13).
  const list = req.query.list;
  const scope: MedicineScope = list === "active" ? "ACTIVE" : list === "inactive" ? "INACTIVE" : "PICKER";
  ok<MedicineList>(res, await searchMedicines(text, scope));
});

clinicRouter.post("/medicines", ...requireCapability("medicine.manage"), async (req, res) => {
  ok(res, { id: await createMedicine(parseOr400(medicineInputSchema, req.body)) }, 201);
});

clinicRouter.put("/medicines/:id", ...requireCapability("medicine.manage"), async (req, res) => {
  await updateMedicine(idParam(req), parseOr400(medicineInputSchema, req.body));
  noContent(res);
});

clinicRouter.put("/medicines/:id/active", ...requireCapability("medicine.manage"), async (req, res) => {
  await setMedicineActive(idParam(req), parseOr400(medicineActiveRequestSchema, req.body).active);
  noContent(res);
});

clinicRouter.post("/medicines/import", ...requireCapability("medicine.manage"), async (req, res) => {
  ok<ImportResult>(res, await importMedicines(parseOr400(importRequestSchema, req.body).csv));
});
