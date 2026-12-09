// The mother's and father's numbers for a child (roles.md 9): read by parents and the receptionist, filled in
// by a parent. Saving reloads the numbers and the child's guardian list.
import { parentPhonesSchema, type SetParentPhonesRequest } from "@pedo/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiGet, apiSend } from "../api/client.ts";
import { queryKeys } from "./query-keys.ts";

export function useParentPhones(childId: number) {
  return useQuery({
    queryKey: queryKeys.parentPhones(childId),
    queryFn: () => apiGet(parentPhonesSchema, `/children/${childId}/parent-phones`),
  });
}

export function useSetParentPhones(childId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: SetParentPhonesRequest) =>
      apiSend(z.undefined(), "PUT", `/children/${childId}/parent-phones`, body),
    onSuccess: () => void client.invalidateQueries({ queryKey: queryKeys.parentPhones(childId) }),
  });
}
