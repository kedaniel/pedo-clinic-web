import { healthSchema } from "@pedo/shared";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api/client.ts";
import { queryKeys } from "./query-keys.ts";

export function useHealth() {
  return useQuery({ queryKey: queryKeys.health(), queryFn: () => apiGet(healthSchema, "/health"), retry: false });
}
