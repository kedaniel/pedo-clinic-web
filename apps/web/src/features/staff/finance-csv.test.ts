import assert from "node:assert/strict";
import { test } from "node:test";
import type { FinanceReport } from "@pedo/shared";
import { cell, financeCsv } from "./finance-csv.ts";

const totals = {
  bills: 2,
  visitsPiastres: 100000,
  feesPiastres: 100000,
  followUpsPiastres: 0,
  vaccinesPiastres: 0,
  discountsPiastres: 5000,
  incomePiastres: 95000,
  expensesPiastres: 200000,
  netPiastres: -105000,
};

test("cells are quoted and spreadsheet formulas defused", () => {
  assert.equal(cell("plain"), "plain");
  assert.equal(cell('a "b", c'), '"a ""b"", c"');
  assert.equal(cell("=SUM(A1)"), "'=SUM(A1)");
  assert.equal(cell(-12), "-12");
});

test("the sheet has totals, discounts and expenses, with a BOM for Arabic", () => {
  const report: FinanceReport = {
    from: "2026-12-01",
    to: "2026-12-11",
    branches: [{ id: 1, nameAr: "النزهة", nameEn: "Nozha", totals }],
    total: totals,
    discounts: [{ visitId: 9, on: "2026-12-02", branchId: 1, amountPiastres: 5000, reason: "Sibling" }],
    expensesByCategory: [],
  };
  const csv = financeCsv(
    report,
    [
      {
        id: 1,
        spentOn: "2026-12-03",
        branchId: 1,
        category: "Rent",
        amountPiastres: 200000,
        note: null,
        recordedBy: "Demo",
      },
    ],
    {
      title: "Finances",
      total: "Total",
      rows: [
        { key: "bills", label: "Bills" },
        { key: "netPiastres", label: "Profit" },
      ],
      discounts: ["Day", "Branch", "Amount", "Reason"],
      expenses: ["Day", "Branch", "Category", "Amount", "Note", "Recorded by"],
    },
    () => "النزهة",
  );
  assert.ok(csv.startsWith("﻿Finances,2026-12-01,2026-12-11\r\n"));
  assert.match(csv, /\r\nProfit,-1050,-1050\r\n/);
  assert.match(csv, /\r\n2026-12-02,النزهة,50,Sibling\r\n/);
  assert.match(csv, /\r\n2026-12-03,النزهة,Rent,2000,,Demo\r\n$/);
});
