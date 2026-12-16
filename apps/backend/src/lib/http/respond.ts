import type { Response } from "express";
import { setServerTiming } from "./timing.ts";

/** Success envelope: {data}. Errors go through the terminal handler in error-handler.ts. */
export function ok<T>(res: Response, data: T, status = 200): void {
  setServerTiming(res);
  res.status(status).json({ data });
}

export function noContent(res: Response): void {
  setServerTiming(res);
  res.status(204).end();
}
