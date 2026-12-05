import { ERROR_STATUS, type ErrorCode } from "@pedo/shared";

/** A refusal. Thrown from routes or services; inside a transaction it rolls the transaction back. */
export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly status: number;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.code = code;
    this.status = ERROR_STATUS[code];
  }
}
