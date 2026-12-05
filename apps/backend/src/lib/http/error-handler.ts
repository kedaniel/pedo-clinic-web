import type { ErrorRequestHandler, RequestHandler } from "express";
import { ErrorCode } from "@pedo/shared";
import { ApiError } from "./api-error.ts";

export const unknownRoute: RequestHandler = (_req, _res, next) => {
  next(new ApiError(ErrorCode.NOT_FOUND, "Route not found."));
};

function isBodyParseError(err: unknown): boolean {
  return typeof err === "object" && err !== null && "type" in err && err.type === "entity.parse.failed";
}

/** Terminal handler: every failure leaves as {error:{code,message}}. A 500 never carries a stack. */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ApiError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }
  if (isBodyParseError(err)) {
    res.status(400).json({ error: { code: ErrorCode.BAD_REQUEST, message: "Malformed JSON body." } });
    return;
  }
  // Server log only; the answer below never carries details.
  console.error("Unhandled error:", err);
  res.status(500).json({ error: { code: ErrorCode.INTERNAL, message: "Something went wrong." } });
};
