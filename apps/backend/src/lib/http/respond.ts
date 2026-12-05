import type { Response } from "express";

/** Success envelope: {data}. Errors go through the terminal handler in error-handler.ts. */
export function ok<T>(res: Response, data: T, status = 200): void {
  res.status(status).json({ data });
}

export function noContent(res: Response): void {
  res.status(204).end();
}
