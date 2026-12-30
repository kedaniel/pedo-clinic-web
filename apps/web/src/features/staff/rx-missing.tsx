// Why a document cannot be saved yet (DR-88): each missing item by name, and a way to the Medicines page when a
// medicine's details are the reason. The page opens in a new tab, so nothing typed in the form is lost.
import type { Medicine, VisitDocuments } from "@pedo/shared";
import { useLang } from "../../i18n/i18n.ts";
import { isUntouched, missingOf, type Line } from "./rx-models.ts";
import { staffHref } from "./routes.ts";

function MedicinesLink() {
  const { t } = useLang();
  return (
    <a
      href={staffHref({ name: "medicines" })}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 w-fit items-center font-extrabold underline"
    >
      {t("rx.openMedicines")}
    </a>
  );
}

/** Shown only when none of the clinic's medicines can be prescribed yet. */
export function NoReadyMedicine({ medicines }: { medicines: Medicine[] }) {
  const { t } = useLang();
  if (medicines.some((m) => m.ready)) return null;
  return (
    <div role="status" className="grid gap-1 rounded-card bg-attention px-4 py-3 text-on-attention">
      <p className="font-bold">{t("rx.noneReady")}</p>
      <MedicinesLink />
    </div>
  );
}

/** `lines` is null for a school report, whose only required part is its text. */
export function MissingList({ lines, ctx }: { lines: Line[] | null; ctx: VisitDocuments }) {
  const { t } = useLang();
  const numbered = (lines ?? []).map((line, i) => ({ line, n: i + 1 }));
  const touched = numbered.filter(({ line }) => !isUntouched(line));
  const checked = touched.length ? touched : numbered.slice(0, 1);
  const missing = checked.flatMap(({ line, n }) => missingOf(line, ctx).map((what) => ({ n, what })));
  const texts = missing.map(({ n, what }) => t("rx.missingLine", { n, what: t(`rx.missing.${what}`) }));
  if (lines === null) texts.push(t("rx.missingReport"));
  else if (lines.length === 0) texts.push(t("rx.missingLine", { n: 1, what: t("rx.missing.MEDICINE") }));
  return (
    <div role="alert" className="grid gap-1 rounded-card bg-attention px-4 py-3 text-on-attention">
      <p className="font-black">{t("rx.missingTitle")}</p>
      <ul className="list-disc ps-6 font-bold">
        {texts.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
      {missing.some(({ what }) => what === "MEDICINE_DETAILS") ? <MedicinesLink /> : null}
    </div>
  );
}
