// Hierarchical query-key factories: invalidate a whole branch with its prefix.
export const queryKeys = {
  health: () => ["health"] as const,
};
