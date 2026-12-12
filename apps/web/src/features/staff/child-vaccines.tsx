// A child's vaccines for the doctor (plan B5): a ready set or a tick per product (Karen chose both, 2026-12-11), the
// planned doses by date, each dose's date with catch-up, move one date, and verify or reject what a guardian
// reported (vaccinations.md 3-5, 8). Three short steps explain how it works.
import type { ChildVaccinePlan } from "@pedo/shared";
import { useState } from "react";
import { Button } from "../../design/button.tsx";
import { DateField } from "../../design/date-field.tsx";
import { Card, Pill, type Tone } from "../../design/card.tsx";
import { useChildVaccinePlan, useVaccinePlanEdit } from "../../hooks/use-vaccines.ts";
import { formatDay, useLang } from "../../i18n/i18n.ts";

type Product = ChildVaccinePlan["products"][number];
type Dose = Product["doses"][number];

const STATUS_TONE: Record<Dose["status"], Tone> = {
  GIVEN: "mint",
  DUE: "butter",
  OVERDUE: "attention",
  UPCOMING: "sunken",
  SKIPPED: "sunken",
};

function DoseRow({ childId, product, dose }: { childId: number; product: Product; dose: Dose }) {
  const { lang, t } = useLang();
  const { override } = useVaccinePlanEdit(childId);
  const [moving, setMoving] = useState(false);
  const record = product.records.find((r) => r.doseNumber === dose.doseNumber && r.status !== "REJECTED");
  const movable = dose.status !== "GIVEN" && dose.status !== "SKIPPED";
  const save = (dueOn: string | null) =>
    override.mutate(
      { productId: product.id, doseNumber: dose.doseNumber, dueOn },
      { onSuccess: () => setMoving(false) },
    );
  return (
    <li className="flex flex-wrap items-center gap-2">
      <span className="font-bold">{t("vaccines.dose", { n: dose.doseNumber })}</span>
      <Pill tone={STATUS_TONE[dose.status]}>{t(`vax.status${dose.status}`)}</Pill>
      {dose.on ? <span>{formatDay(lang, dose.on)}</span> : null}
      {dose.overridden ? <Pill>{t("vax.moved")}</Pill> : null}
      {record?.source === "GUARDIAN" ? <Pill tone="peach">{t("vax.byGuardian")}</Pill> : null}
      {movable && !moving ? (
        <Button variant="quiet" onClick={() => setMoving(true)}>
          {t("vax.move")}
        </Button>
      ) : null}
      {moving ? (
        <DateField compact label={t("vax.moveTo")} value={dose.on ?? ""} onChange={(day) => day && save(day)} />
      ) : null}
      {dose.overridden ? (
        <Button variant="quiet" onClick={() => save(null)}>
          {t("vax.clearMove")}
        </Button>
      ) : null}
    </li>
  );
}

type Record_ = Product["records"][number];

/** A guardian's report: verify as reported, verify with a corrected date, or reject (vaccinations.md 5). */
function ReportRow({ childId, record }: { childId: number; record: Record_ }) {
  const { lang, t } = useLang();
  const { review } = useVaccinePlanEdit(childId);
  const [givenOn, setGivenOn] = useState(record.givenOn);
  const verify = () =>
    review.mutate({ id: record.id, action: "VERIFY", ...(givenOn !== record.givenOn ? { givenOn } : {}) });
  return (
    <li className="flex flex-wrap items-center gap-2 rounded-card bg-peach p-3">
      <span className="font-bold">
        {t("vax.reportedLine", { n: record.doseNumber, date: formatDay(lang, record.givenOn) })}
      </span>
      <DateField compact label={t("vax.correctDate")} value={givenOn} onChange={(day) => day && setGivenOn(day)} />
      <Button variant="secondary" disabled={review.isPending} onClick={verify}>
        {t("vax.verify")}
      </Button>
      <Button
        variant="quiet"
        disabled={review.isPending}
        onClick={() => review.mutate({ id: record.id, action: "REJECT" })}
      >
        {t("vax.reject")}
      </Button>
      {review.isError ? <p role="alert">{t("vax.dateInvalid")}</p> : null}
    </li>
  );
}

function Reports({ childId, product }: { childId: number; product: Product }) {
  const pending = product.records.filter((r) => r.status === "REPORTED");
  if (pending.length === 0) return null;
  return (
    <ul className="grid gap-2">
      {pending.map((r) => (
        <ReportRow key={r.id} childId={childId} record={r} />
      ))}
    </ul>
  );
}

function HowTo({ plan, childId }: { plan: ChildVaccinePlan; childId: number }) {
  const { t } = useLang();
  const { setPlan } = useVaccinePlanEdit(childId);
  const all = plan.products.map((p) => p.id);
  const government = plan.products.filter((p) => p.programme === "GOVERNMENT").map((p) => p.id);
  return (
    <div className="grid gap-3 rounded-card bg-sky p-4">
      <h3 className="font-black">{t("vax.howTitle")}</h3>
      <ol className="grid list-decimal gap-1 ps-6">
        <li>{t("vax.how1")}</li>
        <li>{t("vax.how2")}</li>
        <li>{t("vax.how3")}</li>
      </ol>
      <span className="flex flex-wrap gap-2">
        <Button pending={setPlan.isPending} onClick={() => setPlan.mutate(all)}>
          {t("vax.setAll")}
        </Button>
        {government.length ? (
          <Button variant="secondary" disabled={setPlan.isPending} onClick={() => setPlan.mutate(government)}>
            {t("vax.setGovernment")}
          </Button>
        ) : null}
      </span>
    </div>
  );
}

/** Every dose still to come on the planned vaccines, soonest first. */
function ByDate({ plan }: { plan: ChildVaccinePlan }) {
  const { lang, t } = useLang();
  const doses = plan.products
    .filter((p) => p.planned)
    .flatMap((p) => p.doses.filter((d) => d.status !== "GIVEN" && d.status !== "SKIPPED").map((d) => ({ p, d })))
    .sort((a, b) => (a.d.on ?? "9999").localeCompare(b.d.on ?? "9999"));
  return (
    <section className="grid gap-2">
      <h3 className="font-black">{t("vax.byDate")}</h3>
      {doses.length === 0 ? (
        <p className="text-text-muted">{t("vax.nothingPlanned")}</p>
      ) : (
        <ol className="grid gap-1">
          {doses.map(({ p, d }) => (
            <li key={`${p.id}-${d.doseNumber}`} className="flex flex-wrap items-center gap-2">
              <span className="min-w-28 font-bold tabular-nums">{d.on ? formatDay(lang, d.on) : "—"}</span>
              <span>
                {p.name} · {t("vaccines.dose", { n: d.doseNumber })}
              </span>
              <Pill tone={STATUS_TONE[d.status]}>{t(`vax.status${d.status}`)}</Pill>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function PlanBody({ childId, plan }: { childId: number; plan: ChildVaccinePlan }) {
  const { t } = useLang();
  const { setPlan } = useVaccinePlanEdit(childId);
  const planned = plan.products.filter((p) => p.planned).map((p) => p.id);
  const toggle = (id: number, on: boolean) => setPlan.mutate(on ? [...planned, id] : planned.filter((x) => x !== id));
  return (
    <div className="grid gap-4">
      <HowTo plan={plan} childId={childId} />
      <ByDate plan={plan} />
      <ul className="grid gap-3">
        {plan.products.map((p) => (
          <li key={p.id} className="grid gap-2 rounded-card bg-surface-sunken p-3">
            <label className="flex min-h-11 items-center gap-3 font-extrabold">
              <input
                type="checkbox"
                className="h-5 w-5 accent-primary"
                checked={p.planned}
                disabled={setPlan.isPending}
                onChange={(e) => toggle(p.id, e.target.checked)}
              />
              {p.name}
              <Pill tone={p.programme === "GOVERNMENT" ? "sky" : "butter"}>
                {t(p.programme === "GOVERNMENT" ? "vaccines.programme" : "vax.private")}
              </Pill>
            </label>
            {p.doses.length ? (
              <ul className="grid gap-1 ps-8">
                {p.doses.map((d) => (
                  <DoseRow key={d.doseNumber} childId={childId} product={p} dose={d} />
                ))}
              </ul>
            ) : null}
            <Reports childId={childId} product={p} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ChildVaccines({ childId }: { childId: number }) {
  const { t } = useLang();
  const query = useChildVaccinePlan(childId);
  return (
    <Card title={t("vax.childTitle")}>
      {query.data ? (
        <PlanBody childId={childId} plan={query.data} />
      ) : (
        <p>{t(query.isError ? "common.error" : "common.loading")}</p>
      )}
    </Card>
  );
}
