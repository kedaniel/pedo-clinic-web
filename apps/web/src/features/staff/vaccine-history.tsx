// The child's vaccine history in the visit (vaccinations.md 10, DR-82): every dose given, newest first, with who
// recorded it. A family's report the doctor has not checked yet says so. Stays on a locked visit: it is read-only.
import { Card, Pill } from "../../design/card.tsx";
import { useChildVaccinePlan } from "../../hooks/use-vaccines.ts";
import { formatDay, useLang } from "../../i18n/i18n.ts";
import { vaccineHistory } from "./vaccine-models.ts";

type Given = ReturnType<typeof vaccineHistory>[number];

function GivenRow({ given }: { given: Given }) {
  const { lang, t } = useLang();
  const unchecked = given.status === "REPORTED";
  const by = given.source === "CLINIC" ? "vax.byClinic" : unchecked ? "vax.byGuardianUnchecked" : "vax.byGuardian";
  return (
    <li className="flex flex-wrap items-center gap-2">
      <span className="min-w-28 font-bold tabular-nums">{formatDay(lang, given.givenOn)}</span>
      <span>
        {given.name} · {t("vaccines.dose", { n: given.doseNumber })}
      </span>
      <Pill tone={given.source === "CLINIC" ? "mint" : "peach"}>{t(by)}</Pill>
    </li>
  );
}

export function VaccineHistory({ childId }: { childId: number }) {
  const { t } = useLang();
  const plan = useChildVaccinePlan(childId);
  const given = plan.data ? vaccineHistory(plan.data) : null;
  return (
    <Card title={t("vax.history")}>
      {given?.length ? (
        <ul className="grid gap-2">
          {given.map((g) => (
            <GivenRow key={g.id} given={g} />
          ))}
        </ul>
      ) : (
        <p className="text-text-muted">
          {t(given ? "vax.noHistory" : plan.isError ? "common.error" : "common.loading")}
        </p>
      )}
    </Card>
  );
}
