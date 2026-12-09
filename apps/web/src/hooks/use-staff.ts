// The doctor's data (plan B). Every answer is parsed with the shared contract.
import { medicineOptionsSchema, myChildrenSchema, queueSchema, type AddAllergyRequest } from "@pedo/shared";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiGet, apiSend } from "../api/client.ts";
import { queryKeys } from "./query-keys.ts";

export function useQueue() {
  return useQuery({
    queryKey: queryKeys.queue(),
    queryFn: () => apiGet(queueSchema, "/queue"),
    refetchInterval: 60_000,
  });
}

/** Staff search; nothing is fetched until the text is long enough to narrow it. */
export function useChildSearch(text: string) {
  const q = text.trim();
  return useQuery({
    queryKey: queryKeys.childSearch(q),
    queryFn: () => apiGet(myChildrenSchema, `/children?q=${encodeURIComponent(q)}`),
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
  });
}

export function useMedicineOptions(text: string) {
  const q = text.trim();
  return useQuery({
    queryKey: queryKeys.medicines(q),
    queryFn: () => apiGet(medicineOptionsSchema, `/medicines?q=${encodeURIComponent(q)}`),
    placeholderData: keepPreviousData,
  });
}

const created = z.object({ id: z.number() });

/** Adds or removes an allergy or a chronic condition, then reloads the profile and the queue flags. */
export function useMedicalEdit(childId: number) {
  const client = useQueryClient();
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: queryKeys.child(childId) });
    await client.invalidateQueries({ queryKey: queryKeys.queue() });
  };
  const base = `/children/${childId}`;
  return {
    addAllergy: useMutation({
      mutationFn: (body: AddAllergyRequest) => apiSend(created, "POST", `${base}/allergies`, body),
      onSuccess: () => void refresh(),
    }),
    addChronic: useMutation({
      mutationFn: (name: string) => apiSend(created, "POST", `${base}/chronic`, { name }),
      onSuccess: () => void refresh(),
    }),
    remove: useMutation({
      mutationFn: ({ what, id }: { what: "allergies" | "chronic"; id: number }) =>
        apiSend(z.undefined(), "DELETE", `${base}/${what}/${id}`),
      onSuccess: () => void refresh(),
    }),
  };
}
