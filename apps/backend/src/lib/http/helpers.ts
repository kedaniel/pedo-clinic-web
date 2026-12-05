import type { Request } from "express";
import type { z } from "zod";
import { ErrorCode } from "@pedo/shared";
import { ApiError } from "./api-error.ts";

/** Parses a positive integer route param or answers 400. */
export function idParam(req: Request, name = "id"): number {
  const raw = req.params[name];
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) throw new ApiError(ErrorCode.BAD_REQUEST, `Invalid ${name}.`);
  return id;
}

/** The 404 every route uses. Say what was not found, never why (no existence leaks across scopes). */
export function notFound(what: string): ApiError {
  return new ApiError(ErrorCode.NOT_FOUND, `${what} not found.`);
}

/** Parses input with a shared Zod schema or answers 400 with the first issue. */
export function parseOr400<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const where = issue?.path.length ? `${issue.path.join(".")}: ` : "";
  throw new ApiError(ErrorCode.VALIDATION_FAILED, `${where}${issue?.message ?? "Invalid input."}`);
}

const MAX_PAGE_SIZE = 100;

/** Reads ?page=&pageSize= into Prisma skip/take, with a capped page size. */
export function pageOf(query: Request["query"], defaultSize = 20): { skip: number; take: number } {
  const page = Math.max(1, Number(query.page) || 1);
  const size = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(query.pageSize) || defaultSize));
  return { skip: (page - 1) * size, take: size };
}
