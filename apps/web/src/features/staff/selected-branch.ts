// The branch the staff member is looking at (the queue and the desk pills), remembered for this tab. Every staff page
// shows its colour as a stripe at the top (Karen, 2026-12-11); null means all branches and no stripe.
import { useSyncExternalStore } from "react";

export type BranchChoice = { id: number; code: string };

const KEY = "branch";
const listeners = new Set<() => void>();

function read(): string | null {
  return sessionStorage.getItem(KEY);
}

export function selectBranch(branch: BranchChoice | null): void {
  if (branch) sessionStorage.setItem(KEY, JSON.stringify(branch));
  else sessionStorage.removeItem(KEY);
  for (const l of listeners) l();
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function parseBranch(raw: string | null): BranchChoice | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<BranchChoice>;
    return typeof v.id === "number" && typeof v.code === "string" ? { id: v.id, code: v.code } : null;
  } catch {
    return null;
  }
}

export function useSelectedBranch(): BranchChoice | null {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return parseBranch(raw);
}
