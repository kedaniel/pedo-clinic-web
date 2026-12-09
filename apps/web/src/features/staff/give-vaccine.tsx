// Records a vaccine dose given at this visit (vaccinations.md 5): the next dose of each planned product, one tap.
// The dose is verified at once and dated the visit day; the bill line comes with chunk C.
import type { ChildVaccinePlan, VisitDetail } from "@pedo/shared";
import { Button } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { errorCodeOf } from "../../hooks/errors.ts";
import { useChildVaccinePlan, useVaccinePlanEdit } from "../../hooks/use-vaccines.ts";
import { formatDay, useLang } from "../../i18n/i18n.ts";

/** The first dose of each planned product that is not given or skipped. */
function nextDoses(plan: ChildVaccinePlan) {
  return plan.products.flatMap((p) => {
    const next = p.planned ? p.doses.find((d) => d.status !== "GIVEN" && d.status !== "SKIPPED") : undefined;
    return next ? [{ product: p, dose: next }] : [];
  });
}

export function GiveVaccine({ visit }: { visit: VisitDetail }) {
  const { lang, t } = useLang();
  const plan = useChildVaccinePlan(visit.childId);
  const { give } = useVaccinePlanEdit(visit.childId);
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
                variant="secondary"
                disabled={give.isPending}
                onClick={() => give.mutate({ visitId: visit.id, productId: product.id, doseNumber: dose.doseNumber })}
              >
                {t("vax.give")}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {error ? <p role="alert">{error}</p> : null}
      {give.isSuccess ? <p role="status">{t("vax.given")}</p> : null}
    </Card>
  );
}
