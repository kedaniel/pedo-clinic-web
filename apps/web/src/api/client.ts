// The one HTTP client. Only src/hooks/ may import it (lint enforces this for pages, features and the kit).
// Every response is parsed with a shared Zod schema, so API drift fails here instead of rendering garbage.
// Signed-in requests carry the access token; an expired one is refreshed once (shared by parallel requests)
// and the request retried. A refused refresh ends the session, which sends the screen back to sign-in.
import { errorBodySchema, sessionSchema, type ErrorCode, type Session } from "@pedo/shared";
import type { z } from "zod";
import { API_URL } from "../config.ts";
import { getSession, setSession } from "./session.ts";

export class ApiClientError extends Error {
  readonly code: ErrorCode | "NETWORK" | "BAD_RESPONSE";
  readonly status: number;

  constructor(code: ApiClientError["code"], status: number, message: string) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function send(path: string, init: RequestInit, accessToken?: string): Promise<Response> {
  const auth: Record<string, string> = accessToken ? { authorization: `Bearer ${accessToken}` } : {};
  // A body is the only reason to send content-type; on a GET it would only add a CORS question.
  const json: Record<string, string> = init.body ? { "content-type": "application/json" } : {};
  try {
    return await fetch(`${API_URL}${path}`, { ...init, headers: { ...json, ...auth, ...init.headers } });
  } catch {
    throw new ApiClientError("NETWORK", 0, "Could not reach the server.");
  }
}

let refreshing: Promise<Session | null> | null = null;

async function refreshOnce(stale: Session): Promise<Session | null> {
  refreshing ??= (async () => {
    const res = await send("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken: stale.refreshToken }),
    });
    const body: unknown = await res.json().catch(() => null);
    const parsed = sessionSchema.safeParse(typeof body === "object" && body !== null && "data" in body && body.data);
    if (res.ok && parsed.success) {
      setSession(parsed.data);
      return parsed.data;
    }
    // Only a refusal signs out; a network failure keeps the session for the next try.
    if (res.status === 401) setSession(null);
    return null;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function authorisedSend(path: string, init: RequestInit): Promise<Response> {
  const session = getSession();
  const res = await send(path, init, session?.accessToken);
  if (res.status !== 401 || !session) return res;
  const fresh = await refreshOnce(session);
  return fresh ? send(path, init, fresh.accessToken) : res;
}

async function request<T extends z.ZodType>(schema: T, path: string, init: RequestInit): Promise<z.infer<T>> {
  const res = await authorisedSend(path, init);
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
