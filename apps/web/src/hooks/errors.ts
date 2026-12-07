import { ApiClientError } from "../api/client.ts";

/** The API error code of a failed request, so screens can word known failures kindly. */
export function errorCodeOf(err: unknown): string | null {
  return err instanceof ApiClientError ? err.code : null;
}
