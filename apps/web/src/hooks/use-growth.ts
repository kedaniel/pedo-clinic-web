// A child's growth measurements (growth.md), for the doctor's chart and the guardian's growth screen.
import { growthSchema } from "@pedo/shared";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api/client.ts";
import { queryKeys } from "./query-keys.ts";

export function useGrowth(childId: number) {
  return useQuery({
    queryKey: queryKeys.growth(childId),
    queryFn: () => apiGet(growthSchema, `/children/${childId}/growth`),
  });
}
