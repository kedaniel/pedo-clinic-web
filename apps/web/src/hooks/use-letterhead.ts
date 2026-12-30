// The clinic's letterhead on prescriptions (visits.md 16). It changes rarely, so it is read once per session.
import { letterheadResponseSchema, type Letterhead } from "@pedo/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiGet, apiSend } from "../api/client.ts";
import { queryKeys } from "./query-keys.ts";

export function useLetterhead() {
  return useQuery({
    queryKey: queryKeys.letterhead(),
    queryFn: async () => (await apiGet(letterheadResponseSchema, "/letterhead")).letterhead,
    staleTime: Infinity,
  });
}

export function useSaveLetterhead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Letterhead) => apiSend(z.undefined(), "PUT", "/letterhead", body),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.letterhead() }),
  });
}
