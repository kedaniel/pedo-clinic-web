// Staff-wide reads that are not about one child: today's queue and the medicines pick list.
import { Router } from "express";
import type { MedicineOptions, Queue } from "@pedo/shared";
import { clinicToday } from "../lib/days.ts";
import { ok } from "../lib/http/respond.ts";
import { requireCapability } from "../lib/permissions/gates.ts";
import { searchMedicines } from "../lib/queries/medicines.ts";
import { listQueue } from "../lib/queries/queue.ts";

export const clinicRouter = Router();

clinicRouter.get("/queue", ...requireCapability("visit.readClinical"), async (_req, res) => {
  const today = clinicToday();
  ok<Queue>(res, { today, visits: await listQueue(today) });
});

clinicRouter.get("/medicines", ...requireCapability("medicine.manage"), async (req, res) => {
  const text = typeof req.query.q === "string" ? req.query.q.slice(0, 50) : "";
  ok<MedicineOptions>(res, { medicines: await searchMedicines(text) });
});
