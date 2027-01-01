// Vaccines at the visit: what is overdue and what is due today (vaccinations.md 10), each recorded with one tap
// (vaccinations.md 5). The next dose of any other planned vaccine waits folded under "Not due yet".
// The dose is verified at once and dated the visit day. The sticker it earns on the mother's side shows here
// (Karen, 2026-12-10): stickers follow the given doses in order, so the new one is number "doses given so far".
// A dose before its scheduled day asks first and shows the due date (Karen, 2026-12-11).
import type { ChildVaccinePlan, VisitDetail } from "@pedo/shared";
import { useState } from "react";
import { Sticker } from "../../design/art.tsx";
import { Button } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useChildVaccinePlan, useVaccinePlanEdit } from "../../hooks/use-vaccines.ts";
import { useChildProfile } from "../../hooks/use-guardian.ts";
import { childName, formatDay, useLang } from "../../i18n/i18n.ts";
import { dosesAtVisit, type WaitingDose } from "./vaccine-models.ts";

const givenCount = (plan: ChildVaccinePlan) =>
  plan.products.reduce((n, p) => n + p.doses.filter((d) => d.status === "GIVEN").length, 0);

function StickerMoment({ childId, sticker }: { childId: number; sticker: number }) {
  const { lang, t } = useLang();
  const child = useChildProfile(childId);
  const name = child.data ? childName(lang, child.data) : "";
  const stickerName = t(`sticker.${sticker % 8}` as "sticker.0");
  return (
    <p role="status" className="flex items-center gap-3 rounded-card bg-butter p-3 font-bold text-text">
      <span className="grid size-16 shrink-0 place-items-center rounded-full bg-surface">
        <Sticker index={sticker} state="done" size={48} />
      </span>
      {t("vax.sticker", { name, sticker: stickerName })}
    </p>
  );
}

type RowProps = { visit: VisitDetail; onGive: (item: WaitingDose) => void; pending: boolean };

function DoseRow({ item, visit, onGive, pending }: { item: WaitingDose } & RowProps) {
  const { lang, t } = useLang();
  const [asking, setAsking] = useState(false);
  const { product, dose } = item;
  const early = dose.on !== null && dose.on > visit.on;
  return (
    <li className="grid gap-2">
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span>
          <span className="font-bold">
            {product.name} · {t("vaccines.dose", { n: dose.doseNumber })}
          </span>{" "}
          <span className="text-text-muted">{dose.on ? formatDay(lang, dose.on) : ""}</span>
        </span>
        {asking || !item.next ? null : (
          <Button disabled={pending} onClick={() => (early ? setAsking(true) : onGive(item))}>
            {t("vax.give")}
          </Button>
        )}
      </span>
      {asking && dose.on ? (
        <div
          role="alertdialog"
          aria-live="assertive"
          className="grid gap-2 rounded-card bg-attention p-3 text-on-attention"
        >
          <p className="font-bold">{t("vax.notDueYet", { name: product.name, day: formatDay(lang, dose.on) })}</p>
          <span className="flex flex-wrap gap-2">
            <Button disabled={pending} onClick={() => (setAsking(false), onGive(item))}>
              {t("vax.giveAnyway")}
            </Button>
            <Button variant="secondary" onClick={() => setAsking(false)}>
              {t("common.cancel")}
            </Button>
          </span>
        </div>
      ) : null}
    </li>
  );
}

/** One titled list of doses; nothing at all when it is empty. */
function DoseList({ title, items, ...row }: { title: string; items: WaitingDose[] } & RowProps) {
  if (items.length === 0) return null;
  return (
    <section className="grid gap-2">
      <h3 className="font-black">{title}</h3>
      <ul className="grid gap-3">
        {items.map((item) => (
          <DoseRow key={`${item.product.id}-${item.dose.doseNumber}`} item={item} {...row} />
        ))}
      </ul>
    </section>
  );
}

function VaccinesNow({ visit, plan }: { visit: VisitDetail; plan: ChildVaccinePlan }) {
  const { t } = useLang();
  const { give } = useVaccinePlanEdit(visit.childId);
  const [earned, setEarned] = useState<number | null>(null);
  const { overdue, today, later } = dosesAtVisit(plan, visit.on);
  const error = give.isError ? t(errorCodeOf(give.error) === "CONFLICT" ? "staff.duplicate" : "common.error") : null;
  const onGive = ({ product, dose }: WaitingDose) => {
    const sticker = givenCount(plan);
    give.mutate(
      { visitId: visit.id, productId: product.id, doseNumber: dose.doseNumber },
      { onSuccess: () => setEarned(sticker) },
    );
  };
  const row = { visit, pending: give.isPending, onGive };
  return (
    <div className="grid gap-4">
      <DoseList title={t("vax.statusOVERDUE")} items={overdue} {...row} />
      <DoseList title={t("vax.dueToday")} items={today} {...row} />
      {today.length === 0 ? <p className="text-text-muted">{t("vax.nothingToday")}</p> : null}
      {later.length ? (
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center font-bold text-primary underline">
            {t("vax.later", { n: later.length })}
          </summary>
          <DoseList title={t("vax.laterTitle")} items={later} {...row} />
        </details>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}
      {earned !== null ? <StickerMoment childId={visit.childId} sticker={earned} /> : null}
    </div>
  );
}

export function GiveVaccine({ visit }: { visit: VisitDetail }) {
  const { t } = useLang();
  const plan = useChildVaccinePlan(visit.childId);
  // Always on an open visit, even while loading or with nothing due (Karen, 2026-12-12); hidden once locked.
  if (!visit.editable) return null;
  return (
    <Card title={t("vax.giveTitle")}>
      {plan.data ? (
        <VaccinesNow visit={visit} plan={plan.data} />
      ) : (
        <p className="text-text-muted">{t(plan.isError ? "common.error" : "common.loading")}</p>
      )}
    </Card>
  );
}
