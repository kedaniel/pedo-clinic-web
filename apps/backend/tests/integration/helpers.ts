import type { AddressInfo } from "node:net";
import { after, before } from "node:test";
import { createApp } from "../../src/app.ts";
import { db, disconnectDb } from "../../src/lib/db.ts";

/** Empties every table this suite can write. The database is throwaway, so this is safe. */
export async function resetDb(): Promise<void> {
  const roots = ["User", "RateLimitHit", "SchedulerLease", "Branch", "MedicineGroup", "VisitType", "Disease"];
  const more = ["VaccineProduct", "ExpenseCategory"];
  const tables = [...roots, ...more].map((t) => `"${t}"`).join(", ");
  // CASCADE empties every table that references these (tokens, children, visits, bills...).
  await db().$executeRawUnsafe(`TRUNCATE ${tables} RESTART IDENTITY CASCADE`);
}

/** Starts the app on a random port for the current test file and returns a fetch helper. */
export function useServer(): {
  call: (method: string, path: string, body?: unknown, token?: string) => Promise<Reply>;
} {
  let base = "";
  let close = () => {};
  before(async () => {
    const server = createApp().listen(0);
    await new Promise((r) => server.once("listening", r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    close = () => server.close();
  });
  after(async () => {
    close();
    await disconnectDb();
  });
  return {
    call: async (method, path, body, token) => {
      const headers: Record<string, string> = { "content-type": "application/json" };
      if (token) headers.authorization = `Bearer ${token}`;
      const res = await fetch(`${base}${path}`, { method, headers, body: body ? JSON.stringify(body) : null });
      const text = await res.text();
      return { status: res.status, body: text ? (JSON.parse(text) as Record<string, never>) : null };
    },
  };
}

type Reply = { status: number; body: Record<string, never> | null };
