// The doctor's data (plan B). Every answer is parsed with the shared contract.
import {
  childDirectorySchema,
  importResultSchema,
  medicineListSchema,
  queueSchema,
  recentChildrenSchema,
  type AddAllergyRequest,
  type Medicine,
  type MedicineInput,
} from "@pedo/shared";
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

/** The doctor calls a waiting child in (visits.md 10); the queue reloads to show "In room". */
export function useCallIn() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (visitId: number) => apiSend(z.undefined(), "POST", `/visits/${visitId}/call-in`, {}),
    onSuccess: () => void client.invalidateQueries({ queryKey: queryKeys.queue() }),
  });
}

/** The Children page list A to Z, 50 at a time; a search of 2+ characters narrows it (Karen, 2026-12-11). */
export function useChildDirectory(text: string) {
  const q = text.trim().length >= 2 ? text.trim() : "";
  return useInfiniteQuery({
    queryKey: queryKeys.childDirectory(q),
    queryFn: ({ pageParam }) =>
      apiGet(childDirectorySchema, `/children-directory?q=${encodeURIComponent(q)}&skip=${pageParam}`),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.more ? pages.length * 50 : undefined),
    placeholderData: keepPreviousData,
  });
}

/** Children seen today and in the last two weeks, for the top of the Children page. */
export function useRecentChildren() {
  return useQuery({
    queryKey: queryKeys.recentChildren(),
    queryFn: () => apiGet(recentChildrenSchema, "/children-recent"),
  });
}

/** Which medicines: the prescription picker (30 ready matches), or the managed list's active or inactive ones. */
type MedicineList = "picker" | "active" | "inactive";

export function useMedicineOptions(text: string, list: MedicineList = "picker") {
  const q = text.trim();
  return useQuery({
    queryKey: queryKeys.medicines(q, list),
    queryFn: () =>
      apiGet(medicineListSchema, `/medicines?q=${encodeURIComponent(q)}${list === "picker" ? "" : `&list=${list}`}`),
    placeholderData: keepPreviousData,
  });
}

/** Every medicine, active or not, so an existing prescription opens with the medicines it was written with. */
export function useEveryMedicine(): Medicine[] | undefined {
  const active = useMedicineOptions("", "active").data;
  const inactive = useMedicineOptions("", "inactive").data;
  return active && inactive ? [...active.medicines, ...inactive.medicines] : undefined;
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

/** Adding, editing and importing medicines; each reloads every medicines list. */
export function useMedicineEdit() {
  const client = useQueryClient();
  const refresh = () => void client.invalidateQueries({ queryKey: queryKeys.medicinesAll() });
  return {
    save: useMutation({
      mutationFn: ({ id, input }: { id: number | null; input: MedicineInput }) =>
        id ? apiSend(z.undefined(), "PUT", `/medicines/${id}`, input) : apiSend(created, "POST", "/medicines", input),
      onSuccess: refresh,
    }),
    setActive: useMutation({
      mutationFn: ({ id, active }: { id: number; active: boolean }) =>
        apiSend(z.undefined(), "PUT", `/medicines/${id}/active`, { active }),
      onSuccess: refresh,
    }),
    importCsv: useMutation({
      mutationFn: (csv: string) => apiSend(importResultSchema, "POST", "/medicines/import", { csv }),
      onSuccess: refresh,
    }),
  };
}
