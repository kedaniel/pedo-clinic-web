// Which child the guardian is looking at, remembered on this device. Falls back to the first child.
import type { ChildSummary } from "@pedo/shared";
import { useSyncExternalStore } from "react";

const KEY = "child";
const listeners = new Set<() => void>();

function read(): string | null {
  return localStorage.getItem(KEY);
}

export function selectChild(id: number): void {
  localStorage.setItem(KEY, String(id));
  for (const l of listeners) l();
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useSelectedChild(children: ChildSummary[] | undefined): ChildSummary | null {
  const saved = useSyncExternalStore(subscribe, read, () => null);
  if (!children?.length) return null;
  return children.find((c) => String(c.id) === saved) ?? (children[0] as ChildSummary);
}
