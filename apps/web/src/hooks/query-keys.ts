// Hierarchical query-key factories: invalidate a whole branch with its prefix.
export const queryKeys = {
  health: () => ["health"] as const,
  children: () => ["children"] as const,
  child: (id: number) => ["children", id] as const,
  sharedVisits: (id: number) => ["children", id, "shared-visits"] as const,
  vaccines: (id: number) => ["children", id, "vaccines"] as const,
  document: (id: number) => ["documents", id] as const,
  dueSoon: () => ["me", "due-soon"] as const,
  reminders: () => ["me", "reminders"] as const,
  pushState: () => ["me", "push-state"] as const,
};
