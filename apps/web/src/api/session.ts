// The signed-in session, kept on this device. The refresh token is in localStorage because the API lives on
// another domain (Vercel Hobby, two projects), where a cookie would be third-party and blocked by phones.
// The short access token stays in memory. DECISIONS.md 23 records the trade-off.
import { sessionSchema, type Session, type SessionUser } from "@pedo/shared";

const KEY = "session";
const listeners = new Set<() => void>();
let cached: Session | null | undefined;

function read(): Session | null {
  try {
    const parsed = sessionSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function getSession(): Session | null {
  if (cached === undefined) cached = read();
  return cached;
}

export function setSession(session: Session | null): void {
  cached = session;
  if (session) localStorage.setItem(KEY, JSON.stringify(session));
  else localStorage.removeItem(KEY);
  for (const l of listeners) l();
}

/** Replaces the user part after PATCH /me, keeping the tokens. */
export function setSessionUser(user: SessionUser): void {
  const session = getSession();
  if (session) setSession({ ...session, user });
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
