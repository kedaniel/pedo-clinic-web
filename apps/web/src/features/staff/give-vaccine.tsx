// Records a vaccine dose given at this visit (vaccinations.md 5): the next dose of each planned product, one tap.
// The dose is verified at once and dated the visit day. The sticker it earns on the mother's side shows here
// (Karen, 2026-12-10): stickers follow the given doses in order, so the new one is number "doses given so far".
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

export function GiveVaccine({ visit }: { visit: VisitDetail }) {
  const { lang, t } = useLang();
  const plan = useChildVaccinePlan(visit.childId);
  const { give } = useVaccinePlanEdit(visit.childId);
  const [earned, setEarned] = useState<number | null>(null);
  if (!visit.editable || !plan.data) return null;
  const next = nextDoses(plan.data);
  const error = give.isError ? t(errorCodeOf(give.error) === "CONFLICT" ? "staff.duplicate" : "common.error") : null;
  return (
    <Card title={t("vax.giveTitle")}>
      {next.length === 0 ? (
        <p className="text-text-muted">{t("vax.nothingDue")}</p>
      ) : (
        <ul className="grid gap-2">
          {next.map(({ product, dose }) => (
            <li key={product.id} className="flex flex-wrap items-center justify-between gap-2">
              <span>
                <span className="font-bold">
                  {product.name} · {t("vaccines.dose", { n: dose.doseNumber })}
                </span>{" "}
                <span className="text-text-muted">{dose.on ? formatDay(lang, dose.on) : ""}</span>
              </span>
              <Button
                disabled={give.isPending}
                onClick={() => {
                  const sticker = givenCount(plan.data);
                  give.mutate(
                    { visitId: visit.id, productId: product.id, doseNumber: dose.doseNumber },
                    { onSuccess: () => setEarned(sticker) },
                  );
                }}
              >
                {t("vax.give")}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {error ? <p role="alert">{error}</p> : null}
      {earned !== null ? <StickerMoment childId={visit.childId} sticker={earned} /> : null}
    </Card>
  );
}
