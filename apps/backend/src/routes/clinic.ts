// Staff-wide reads and settings that are not about one child: today's queue and the medicines list.
import { Router } from "express";
import {
  importRequestSchema,
  medicineInputSchema,
  type ImportResult,
  type MedicineList,
  type Queue,
} from "@pedo/shared";
import { clinicToday } from "../lib/days.ts";
import { idParam, parseOr400 } from "../lib/http/helpers.ts";
import { noContent, ok } from "../lib/http/respond.ts";
import { createMedicine, importMedicines, updateMedicine } from "../lib/medicines/manage.ts";
import { requireCapability } from "../lib/permissions/gates.ts";
import { searchMedicines } from "../lib/queries/medicines.ts";
import { listBranches, listQueue } from "../lib/queries/queue.ts";

export const clinicRouter = Router();

clinicRouter.get("/queue", ...requireCapability("visit.readClinical"), async (_req, res) => {
  const today = clinicToday();
  ok<Queue>(res, { today, branches: await listBranches(), visits: await listQueue(today) });
});

clinicRouter.get("/medicines", ...requireCapability("medicine.manage"), async (req, res) => {
  const text = typeof req.query.q === "string" ? req.query.q.slice(0, 50) : "";
  const take = req.query.all === "1" ? 500 : 30;
  ok<MedicineList>(res, await searchMedicines(text, take));
});

clinicRouter.post("/medicines", ...requireCapability("medicine.manage"), async (req, res) => {
  ok(res, { id: await createMedicine(parseOr400(medicineInputSchema, req.body)) }, 201);
});

clinicRouter.put("/medicines/:id", ...requireCapability("medicine.manage"), async (req, res) => {
  await updateMedicine(idParam(req), parseOr400(medicineInputSchema, req.body));
  noContent(res);
});

clinicRouter.post("/medicines/import", ...requireCapability("medicine.manage"), async (req, res) => {
  ok<ImportResult>(res, await importMedicines(parseOr400(importRequestSchema, req.body).csv));
});
