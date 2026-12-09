// The doctor's money data (plan B6): prices, expenses and the report. Every answer is parsed with the shared
// contract; every change reloads what it touches.
import {
  expenseCategoriesSchema,
  expenseListSchema,
  financeReportSchema,
  pricesSchema,
  type ExpenseRequest,
  type PricesRequest,
} from "@pedo/shared";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiGet, apiSend } from "../api/client.ts";
import { queryKeys } from "./query-keys.ts";

const created = z.object({ id: z.number() });
const none = z.undefined();
type Range = { from: string; to: string };

export function usePrices() {
  return useQuery({ queryKey: queryKeys.prices(), queryFn: () => apiGet(pricesSchema, "/prices") });
}

export function usePricesEdit() {
  const client = useQueryClient();
  const refresh = () => void client.invalidateQueries({ queryKey: queryKeys.prices() });
  return {
    save: useMutation({
      mutationFn: (body: PricesRequest) => apiSend(none, "PUT", "/prices", body),
      onSuccess: refresh,
    }),
    addType: useMutation({
      mutationFn: (body: { nameAr: string; nameEn: string }) => apiSend(created, "POST", "/visit-types", body),
      onSuccess: refresh,
    }),
  };
}

export function useExpenseCategories() {
  return useQuery({
    queryKey: queryKeys.expenseCategories(),
    queryFn: () => apiGet(expenseCategoriesSchema, "/expense-categories"),
  });
}

export function useExpenses(range: Range) {
  return useQuery({
    queryKey: queryKeys.expenses(range.from, range.to),
    queryFn: () => apiGet(expenseListSchema, `/expenses?from=${range.from}&to=${range.to}`),
    placeholderData: keepPreviousData,
  });
}

export function useFinanceReport(range: Range) {
  return useQuery({
    queryKey: queryKeys.financeReport(range.from, range.to),
    queryFn: () => apiGet(financeReportSchema, `/finance/report?from=${range.from}&to=${range.to}`),
    placeholderData: keepPreviousData,
  });
}

/** Recording or deleting an expense reloads the lists and the report; a category change reloads the pick list. */
export function useExpenseEdit() {
  const client = useQueryClient();
  const refresh = () => void client.invalidateQueries({ queryKey: queryKeys.finance() });
  return {
    record: useMutation({
      mutationFn: (body: ExpenseRequest) => apiSend(created, "POST", "/expenses", body),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: number) => apiSend(none, "DELETE", `/expenses/${id}`),
      onSuccess: refresh,
    }),
    saveCategory: useMutation({
      mutationFn: ({ id, name }: { id: number | null; name: string }) =>
        id
          ? apiSend(none, "PUT", `/expense-categories/${id}`, { name })
          : apiSend(created, "POST", "/expense-categories", { name }),
      onSuccess: refresh,
    }),
  };
}
