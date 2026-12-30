// The bill she collects (plan C2, finance.md 1, 3-4): the visit or follow-up fee and a line per vaccine
// given, a discount that needs a reason, and one tap to mark it collected. A collected bill is final.
import type { Bill } from "@pedo/shared";
import { useState, type FormEvent } from "react";
import { Button } from "../../design/button.tsx";
import { Callout, Card } from "../../design/card.tsx";
import { Field } from "../../design/field.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useBill, useCollect } from "../../hooks/use-reception.ts";
import { formatMoney, useLang } from "../../i18n/i18n.ts";
import { Async, Page } from "../guardian/parts.tsx";
import { piastresOf } from "./finance-models.ts";
import { staffHref } from "./routes.ts";

const NOTE_KEYS = {
  FREE_FOLLOW_UP: "bill.freeFollowUp",
  NOT_MARKED: "bill.notMarked",
  NO_PRICE: "bill.noPrice",
  FULL_FEE: "bill.fullFee",
} as const;

function lineName(line: Bill["lines"][number], t: ReturnType<typeof useLang>["t"]): string {
  if (line.kind === "FOLLOW_UP_FEE") return t("bill.followUpFee");
  return line.kind === "VISIT_FEE" ? t("bill.fee", { type: line.label }) : line.label;
}

function Lines({ bill }: { bill: Bill }) {
  const { lang, t } = useLang();
  return (
    <ul className="grid gap-2">
      {bill.lines.map((l, i) => (
        <li key={i} className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-surface-sunken pb-2">
          <span className="grid">
            <span className="font-bold">{lineName(l, t)}</span>
            {l.note ? <span className="text-sm text-text-muted">{t(NOTE_KEYS[l.note])}</span> : null}
          </span>
          <span className="font-bold tabular-nums">{formatMoney(lang, l.amountPiastres)}</span>
        </li>
      ))}
      {bill.discountPiastres > 0 ? (
        <li className="flex justify-between gap-3">
          <span>{t("bill.discountLine", { reason: bill.discountReason ?? "" })}</span>
          <span className="tabular-nums">−{formatMoney(lang, bill.discountPiastres)}</span>
        </li>
      ) : null}
    </ul>
  );
}

function CollectForm({ bill }: { bill: Bill }) {
  const { lang, t } = useLang();
  const collect = useCollect(bill.visitId);
  const [discount, setDiscount] = useState("");
  const [reason, setReason] = useState("");
  const discountPiastres = discount.trim() ? piastresOf(discount) : 0;
  const due = bill.totalPiastres - (discountPiastres ?? 0);
  const ok = discountPiastres !== null && due >= 0 && (discountPiastres === 0 || reason.trim() !== "");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (ok) collect.mutate({ discountPiastres: discountPiastres ?? 0, discountReason: reason.trim() || null });
  };
  const notMarked = bill.lines.some((l) => l.note === "NOT_MARKED");
  const code = collect.isError ? errorCodeOf(collect.error) : null;
  return (
    <form onSubmit={submit} className="grid gap-3">
      {notMarked ? <Callout>{t("bill.waitDoctor")}</Callout> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label={t("bill.discount")}
          inputMode="decimal"
          value={discount}
          onChange={(e) => setDiscount(e.target.value)}
        />
        <Field
          label={t("bill.reason")}
          dir="auto"
          maxLength={200}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
      <p className="text-2xl font-black tabular-nums">
        {t("bill.due", { amount: formatMoney(lang, Math.max(due, 0)) })}
      </p>
      <Button type="submit" pending={collect.isPending} disabled={!ok || notMarked}>
        {t("bill.collect")}
      </Button>
      {code ? <p role="alert">{t(code === "CONFLICT" ? "bill.conflict" : "common.error")}</p> : null}
    </form>
  );
}

export function BillScreen({ visitId }: { visitId: number }) {
  const { lang, t } = useLang();
  const query = useBill(visitId);
  return (
    <Page title={t("bill.title")} back={staffHref({ name: "desk" })}>
      <Async query={query}>
        {(bill) => (
          <Card>
            <div className="grid gap-4">
              <Lines bill={bill} />
              {bill.collected ? (
                <p className="text-xl font-black">
                  {t("bill.paid", { amount: formatMoney(lang, bill.totalPiastres) })}
                </p>
              ) : (
                <CollectForm bill={bill} />
              )}
            </div>
          </Card>
        )}
      </Async>
    </Page>
  );
}
