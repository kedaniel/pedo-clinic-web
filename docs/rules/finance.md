# Finance rulings

Status: Ruled on 2026-12-06 (grill-me session) · Owner: Karen

## Rulings

1. A **follow-up within 2 weeks** of a paid visit is free; after 2 weeks it is a full fee. Only paid visits set
   a follow-up date (follow-ups do not chain). Day 14 after the paid visit is still free (Karen, 2026-12-07).
2. **Fees are per visit type per branch** (for example consultation 500, urgent 700 in one branch; another
   branch has its own prices), configurable in the app. Only the doctor sets prices.
3. **Vaccines are separate bill lines.** A private vaccine costs its price (set per vaccine per branch); a
   government-programme vaccine is charged a service fee only (set per branch). A vaccine given at a free
   follow-up is still charged.
4. The **receptionist** sees the bill she collects and may give a discount with a reason; the discount and its
   reason show in the doctor's report. She never sees totals.
5. **Expenses**: the doctor and the receptionist record expenses (date, branch, category, amount, note).
   Categories are editable by the doctor.
6. The **doctor's report** shows income, expenses and net per branch, for a day, a month or any range.
   The net is called **Profit** and goes below zero when expenses are higher; there is no separate "Loss"
   (Karen, 2026-12-11).
7. The report **downloads as a CSV spreadsheet** for the chosen days: totals per branch, discounts with reasons
   and every expense (Karen chose CSV over an Excel file, 2026-12-11, so no new package).

## Deferred (and why)

- Vaccine stock tracking: a separate feature.

## Out of scope

- Payment gateways or online payment.

## Checked by

- `packages/shared/src/rules/follow-up.test.ts` (the free window); database CHECKs in
  `apps/backend/tests/integration/clinic-schema.test.ts`
- `apps/backend/tests/integration/doctor-finance.test.ts` (rulings 2-6: prices, expenses, the report and who
  may see it)
- `apps/backend/tests/integration/reception.test.ts` (rulings 1, 3-5: the bill by the follow-up rule, a discount
  needing a reason, collected once, her expenses without totals)
