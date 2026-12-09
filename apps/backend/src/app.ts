import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { config } from "./lib/config.ts";
import { errorHandler, unknownRoute } from "./lib/http/error-handler.ts";
import { authRouter } from "./routes/auth.ts";
import { childrenRouter } from "./routes/children.ts";
import { clinicRouter } from "./routes/clinic.ts";
import { financeRouter } from "./routes/finance.ts";
import { receptionRouter } from "./routes/reception.ts";
import { vaccinesRouter } from "./routes/vaccines.ts";
import { visitsRouter } from "./routes/visits.ts";
import { documentsRouter } from "./routes/documents.ts";
import { healthRouter } from "./routes/health.ts";
import { jobsRouter } from "./routes/jobs.ts";
import { meRouter } from "./routes/me.ts";

/** Every router the API mounts. The permission-matrix test walks this list. */
export const ROUTERS = [
  healthRouter,
  authRouter,
  meRouter,
  childrenRouter,
  documentsRouter,
  jobsRouter,
  clinicRouter,
  visitsRouter,
  vaccinesRouter,
  financeRouter,
  receptionRouter,
];

export function createApp(): Express {
  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  // An API read by other origins (the web app, later mobile): CORS decides who may read, not CORP.
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(cors({ origin: config().corsOrigins }));
  app.use(express.json({ limit: "100kb" }));
  for (const router of ROUTERS) app.use(router);
  app.use(unknownRoute);
  app.use(errorHandler);
  return app;
}
