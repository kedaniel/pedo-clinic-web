// The one HTTP client. Only src/hooks/ may import it (lint enforces this for pages, features and the kit).
// Every response is parsed with a shared Zod schema, so API drift fails here instead of rendering garbage.
import { errorBodySchema, type ErrorCode } from "@pedo/shared";
import type { z } from "zod";
import { API_URL } from "../config.ts";

export class ApiClientError extends Error {
  readonly code: ErrorCode | "NETWORK" | "BAD_RESPONSE";
  readonly status: number;

  constructor(code: ApiClientError["code"], status: number, message: string) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function request<T extends z.ZodType>(schema: T, path: string, init: RequestInit): Promise<z.infer<T>> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { "content-type": "application/json", ...init.headers },
    });
  } catch {
    throw new ApiClientError("NETWORK", 0, "Could not reach the server.");
  }
  const body: unknown = res.status === 204 ? { data: undefined } : await res.json().catch(() => null);
  if (!res.ok) {
    const parsed = errorBodySchema.safeParse(body);
    if (parsed.success) throw new ApiClientError(parsed.data.error.code, res.status, parsed.data.error.message);
    throw new ApiClientError("BAD_RESPONSE", res.status, "Unexpected server answer.");
  }
  const data = typeof body === "object" && body !== null && "data" in body ? body.data : undefined;
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new ApiClientError("BAD_RESPONSE", res.status, "Unexpected server answer.");
  return parsed.data as z.infer<T>;
}

export function apiGet<T extends z.ZodType>(schema: T, path: string): Promise<z.infer<T>> {
  return request(schema, path, { method: "GET" });
}

export function apiSend<T extends z.ZodType>(
  schema: T,
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
): Promise<z.infer<T>> {
  return request(schema, path, { method, body: body === undefined ? null : JSON.stringify(body) });
}
