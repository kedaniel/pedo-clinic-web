// The doctor's visit data (plan B2). Every answer is parsed with the shared contract.
import {
  childVisitsSchema,
  visitDocumentsSchema,
  type DocumentRequest,
  visitDetailSchema,
  type AddCommentRequest,
  type EditCommentRequest,
  type UpdateVisitRequest,
} from "@pedo/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiGet, apiSend } from "../api/client.ts";
import { queryKeys } from "./query-keys.ts";

export function useVisit(id: number) {
  return useQuery({ queryKey: queryKeys.visit(id), queryFn: () => apiGet(visitDetailSchema, `/visits/${id}`) });
}

export function useChildVisits(childId: number) {
  return useQuery({
    queryKey: queryKeys.childVisits(childId),
    queryFn: () => apiGet(childVisitsSchema, `/children/${childId}/visits`),
  });
}

/** Marking, weight, follow-up and comments; each reloads the visit, the queue and the child's visit list. */
export function useVisitEdit(visitId: number, childId: number) {
  const client = useQueryClient();
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: queryKeys.visit(visitId) });
    await client.invalidateQueries({ queryKey: queryKeys.queue() });
    await client.invalidateQueries({ queryKey: queryKeys.childVisits(childId) });
    await client.invalidateQueries({ queryKey: queryKeys.growth(childId) });
  };
  return {
    update: useMutation({
      mutationFn: (body: UpdateVisitRequest) => apiSend(z.undefined(), "PATCH", `/visits/${visitId}`, body),
      onSettled: () => void refresh(),
    }),
    correctDiagnosis: useMutation({
      mutationFn: (body: string) =>
        apiSend(z.object({ id: z.number() }), "POST", `/visits/${visitId}/diagnosis-corrections`, { body }),
      onSuccess: () => void refresh(),
    }),
    addComment: useMutation({
      mutationFn: (body: AddCommentRequest) =>
        apiSend(z.object({ id: z.number() }), "POST", `/visits/${visitId}/comments`, body),
      onSuccess: () => void refresh(),
    }),
    editComment: useMutation({
      mutationFn: ({ id, ...body }: EditCommentRequest & { id: number }) =>
        apiSend(z.undefined(), "PATCH", `/comments/${id}`, body),
      onSuccess: () => void refresh(),
    }),
  };
}

/** Finish visit (visits.md 11): reloads the visit, the queue and the desk so the bill shows as ready. */
export function useFinishVisit(visitId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => apiSend(z.undefined(), "POST", `/visits/${visitId}/finish`, {}),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.visit(visitId) });
      await client.invalidateQueries({ queryKey: queryKeys.queue() });
    },
  });
}

export function useVisitDocuments(visitId: number) {
  return useQuery({
    queryKey: queryKeys.visitDocuments(visitId),
    queryFn: () => apiGet(visitDocumentsSchema, `/visits/${visitId}/documents`),
  });
}

/** Send (visits.md 15): the child's guardians see the document from now on. */
export function useSendDocument(visitId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiSend(z.undefined(), "POST", `/documents/${id}/send`, {}),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.visitDocuments(visitId) }),
  });
}

/** Saves a new document (or a replacement) or edits one inside its 24 hours. */
export function useSaveDocument(visitId: number, childId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number | null; body: DocumentRequest }) =>
      id
        ? apiSend(z.undefined(), "PUT", `/documents/${id}`, body)
        : apiSend(z.object({ id: z.number() }), "POST", `/visits/${visitId}/documents`, body),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.visitDocuments(visitId) });
      await client.invalidateQueries({ queryKey: queryKeys.childVisits(childId) });
    },
  });
}
