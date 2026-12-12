// Records a vaccine dose given at this visit (vaccinations.md 5): the next dose of each planned product, one tap.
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

/** The first dose of each planned product that is not given or skipped. */
function nextDoses(plan: ChildVaccinePlan) {
  return plan.products.flatMap((p) => {
    const next = p.planned ? p.doses.find((d) => d.status !== "GIVEN" && d.status !== "SKIPPED") : undefined;
    return next ? [{ product: p, dose: next }] : [];
  });
}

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

type Next = ReturnType<typeof nextDoses>[number];

function DoseRow({
  item,
  visit,
  onGive,
  pending,
}: {
  item: Next;
  visit: VisitDetail;
  onGive: () => void;
  pending: boolean;
}) {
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
        {asking ? null : (
          <Button disabled={pending} onClick={() => (early ? setAsking(true) : onGive())}>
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
            <Button disabled={pending} onClick={() => (setAsking(false), onGive())}>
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

export function GiveVaccine({ visit }: { visit: VisitDetail }) {
  const { t } = useLang();
  const plan = useChildVaccinePlan(visit.childId);
  const { give } = useVaccinePlanEdit(visit.childId);
  const [earned, setEarned] = useState<number | null>(null);
  // Always on an open visit, even while loading or with nothing due (Karen, 2026-12-12); hidden once locked.
  if (!visit.editable) return null;
  if (!plan.data)
    return (
      <Card title={t("vax.giveTitle")}>
        <p className="text-text-muted">{t(plan.isError ? "common.error" : "common.loading")}</p>
      </Card>
    );
  const data = plan.data;
  const next = nextDoses(data);
  const error = give.isError ? t(errorCodeOf(give.error) === "CONFLICT" ? "staff.duplicate" : "common.error") : null;
  const giveDose = ({ product, dose }: Next) => {
    const sticker = givenCount(data);
    give.mutate(
      { visitId: visit.id, productId: product.id, doseNumber: dose.doseNumber },
      { onSuccess: () => setEarned(sticker) },
    );
  };
  return (
    <Card title={t("vax.giveTitle")}>
      {next.length === 0 ? (
        <p className="text-text-muted">{t("vax.nothingDue")}</p>
      ) : (
        <ul className="grid gap-3">
          {next.map((item) => (
            <DoseRow
              key={item.product.id}
              item={item}
              visit={visit}
              pending={give.isPending}
              onGive={() => giveDose(item)}
            />
          ))}
        </ul>
      )}
      {error ? <p role="alert">{error}</p> : null}
      {earned !== null ? <StickerMoment childId={visit.childId} sticker={earned} /> : null}
    </Card>
  );
}
