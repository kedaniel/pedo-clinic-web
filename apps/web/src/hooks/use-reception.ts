// The receptionist's data (plan C). Every answer is parsed with the shared contract; every change reloads what it
// touches. Codes come back once and are shown only until she sends them.
import {
  billSchema,
  callListSchema,
  childGuardiansSchema,
  codeResultSchema,
  deskSchema,
  myExpensesSchema,
  type CheckInRequest,
  type CollectRequest,
  type InviteRequest,
  type RegisterChildRequest,
} from "@pedo/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiGet, apiSend } from "../api/client.ts";
import { queryKeys } from "./query-keys.ts";

const created = z.object({ id: z.number() });
const none = z.undefined();

export function useDesk() {
  return useQuery({ queryKey: queryKeys.desk(), queryFn: () => apiGet(deskSchema, "/desk"), refetchInterval: 60_000 });
}

export function useBill(visitId: number) {
  return useQuery({ queryKey: queryKeys.bill(visitId), queryFn: () => apiGet(billSchema, `/visits/${visitId}/bill`) });
}

export function useGuardians(childId: number) {
  return useQuery({
    queryKey: queryKeys.guardians(childId),
    queryFn: () => apiGet(childGuardiansSchema, `/children/${childId}/guardians`),
  });
}

export function useCallList() {
  return useQuery({ queryKey: queryKeys.callList(), queryFn: () => apiGet(callListSchema, "/call-list") });
}

export function useMyExpenses() {
  return useQuery({ queryKey: queryKeys.myExpenses(), queryFn: () => apiGet(myExpensesSchema, "/expenses/mine") });
}

export function useRegisterChild() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: RegisterChildRequest) => apiSend(created, "POST", "/children", body),
    onSuccess: () => void client.invalidateQueries({ queryKey: queryKeys.children() }),
  });
}

/** Inviting (or resending), reset codes and closing; each reloads the child's guardian list. */
export function useGuardianEdit(childId: number) {
  const client = useQueryClient();
  const refresh = () => {
    void client.invalidateQueries({ queryKey: queryKeys.guardians(childId) });
    void client.invalidateQueries({ queryKey: queryKeys.parentPhones(childId) });
  };
  return {
    invite: useMutation({
      mutationFn: (body: InviteRequest) => apiSend(codeResultSchema, "POST", `/children/${childId}/guardians`, body),
      onSuccess: refresh,
    }),
    reset: useMutation({
      mutationFn: (guardianId: number) => apiSend(codeResultSchema, "POST", `/guardians/${guardianId}/reset-code`),
      onSuccess: refresh,
    }),
    close: useMutation({
      mutationFn: (guardianId: number) => apiSend(none, "POST", `/guardians/${guardianId}/close`),
      onSuccess: refresh,
    }),
  };
}

export function useCheckIn() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: CheckInRequest) => apiSend(created, "POST", "/visits", body),
    onSuccess: (_visit, { childId }) => {
      void client.invalidateQueries({ queryKey: queryKeys.desk() });
      void client.invalidateQueries({ queryKey: queryKeys.queue() });
      void client.invalidateQueries({ queryKey: queryKeys.childVisits(childId) });
    },
  });
}

export function useCollect(visitId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: CollectRequest) => apiSend(none, "POST", `/visits/${visitId}/bill/collect`, body),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.bill(visitId) });
      void client.invalidateQueries({ queryKey: queryKeys.desk() });
    },
  });
}
