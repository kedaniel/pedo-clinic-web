// The guardian's data (plan A). Every answer is parsed with the shared contract.
import {
  childProfileSchema,
  dueSoonSchema,
  myChildrenSchema,
  printableDocumentSchema,
  sharedVisitsSchema,
  vaccineTimelineSchema,
  type FoodCode,
} from "@pedo/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiGet, apiSend } from "../api/client.ts";
import { queryKeys } from "./query-keys.ts";

export function useMyChildren() {
  return useQuery({ queryKey: queryKeys.children(), queryFn: () => apiGet(myChildrenSchema, "/children") });
}

export function useChildProfile(id: number) {
  return useQuery({ queryKey: queryKeys.child(id), queryFn: () => apiGet(childProfileSchema, `/children/${id}`) });
}

export function useSharedVisits(id: number) {
  return useQuery({
    queryKey: queryKeys.sharedVisits(id),
    queryFn: () => apiGet(sharedVisitsSchema, `/children/${id}/shared-visits`),
  });
}

export function useVaccineTimeline(id: number) {
  return useQuery({
    queryKey: queryKeys.vaccines(id),
    queryFn: () => apiGet(vaccineTimelineSchema, `/children/${id}/vaccines`),
  });
}

export function useDocument(id: number) {
  return useQuery({
    queryKey: queryKeys.document(id),
    queryFn: () => apiGet(printableDocumentSchema, `/documents/${id}`),
  });
}

export function useDueSoon() {
  return useQuery({ queryKey: queryKeys.dueSoon(), queryFn: () => apiGet(dueSoonSchema, "/me/due-soon") });
}

export function useFoodTick(childId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ code, triedOn }: { code: FoodCode; triedOn: string | null }) =>
      triedOn
        ? apiSend(z.undefined(), "PUT", `/children/${childId}/foods/${code}`, { triedOn })
        : apiSend(z.undefined(), "DELETE", `/children/${childId}/foods/${code}`),
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.child(childId) }),
  });
}

export function useReportDose(childId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { productId: number; doseNumber: number; givenOn: string }) =>
      apiSend(z.object({ id: z.number() }), "POST", `/children/${childId}/vaccine-reports`, input),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.vaccines(childId) });
      await client.invalidateQueries({ queryKey: queryKeys.dueSoon() });
    },
  });
}
