// The doctor's vaccine data (plan B5): the catalogue, a child's plan and the changes he makes to both.
import { childVaccinePlanSchema, vaccineCatalogueSchema, type ProductRequest } from "@pedo/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiGet, apiSend } from "../api/client.ts";
import { queryKeys } from "./query-keys.ts";

const created = z.object({ id: z.number() });
const none = z.undefined();

export function useVaccineCatalogue() {
  return useQuery({
    queryKey: queryKeys.vaccineCatalogue(),
    queryFn: () => apiGet(vaccineCatalogueSchema, "/vaccine-catalogue"),
  });
}

export function useCatalogueEdit() {
  const client = useQueryClient();
  const refresh = () => void client.invalidateQueries({ queryKey: queryKeys.vaccineCatalogue() });
  return {
    addDisease: useMutation({
      mutationFn: (body: { code: string; nameAr: string; nameEn: string }) =>
        apiSend(created, "POST", "/diseases", body),
      onSuccess: refresh,
    }),
    saveProduct: useMutation({
      mutationFn: ({ id, input }: { id: number | null; input: ProductRequest }) =>
        id
          ? apiSend(none, "PUT", `/vaccine-products/${id}`, input)
          : apiSend(created, "POST", "/vaccine-products", input),
      onSuccess: refresh,
    }),
  };
}

export function useChildVaccinePlan(childId: number) {
  return useQuery({
    queryKey: queryKeys.vaccinePlan(childId),
    queryFn: () => apiGet(childVaccinePlanSchema, `/children/${childId}/vaccine-plan`),
  });
}

/** Every change reloads the doctor's plan and the guardian-side timeline of the same child. */
export function useVaccinePlanEdit(childId: number) {
  const client = useQueryClient();
  const refresh = () => {
    void client.invalidateQueries({ queryKey: queryKeys.vaccinePlan(childId) });
    void client.invalidateQueries({ queryKey: queryKeys.vaccines(childId) });
  };
  const base = `/children/${childId}`;
  return {
    setPlan: useMutation({
      mutationFn: (productIds: number[]) => apiSend(none, "PUT", `${base}/vaccine-plan`, { productIds }),
      onSuccess: refresh,
    }),
    override: useMutation({
      mutationFn: (body: { productId: number; doseNumber: number; dueOn: string | null }) =>
        apiSend(none, "PUT", `${base}/vaccine-overrides`, body),
      onSuccess: refresh,
    }),
    review: useMutation({
      mutationFn: ({ id, ...body }: { id: number; action: "VERIFY" | "REJECT"; givenOn?: string }) =>
        apiSend(none, "PATCH", `/vaccine-doses/${id}`, body),
      onSuccess: refresh,
    }),
    give: useMutation({
      mutationFn: ({ visitId, ...body }: { visitId: number; productId: number; doseNumber: number }) =>
        apiSend(created, "POST", `/visits/${visitId}/vaccine-doses`, body),
      onSuccess: refresh,
    }),
  };
}
