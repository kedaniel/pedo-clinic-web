// The growth chart with a tab per measurement (growth.md). The doctor gets every indicator and the last
// percentile; guardians get weight, length and head as curves with a plain explanation, never a percentile.
import { INFANT_LAST_DAY, percentileOf, zScoreOf, type Growth, type GrowthIndicator } from "@pedo/shared";
import { useState } from "react";
import { Card } from "../../design/card.tsx";
import { useGrowth } from "../../hooks/use-growth.ts";
import { childName, formatDay, useLang } from "../../i18n/i18n.ts";
import { GrowthChart } from "./growth-chart.tsx";
import { ageInDays, pointsOf, sheetsFor, type Sheet } from "./growth-models.ts";

type Mode = "doctor" | "parent";
const INDICATORS: Record<Mode, GrowthIndicator[]> = {
  doctor: ["weight", "height", "head", "bmi"],
  parent: ["weight", "height", "head"],
};

function localToday(): string {
  return new Date().toLocaleDateString("en-CA");
}

type Choice<T extends string> = { id: T; label: string };

/** One row on a phone, so Head sits beside Weight (Karen, 2026-12-11); five tabs need a second row to be read. */
function Tabs<T extends string>({
  items,
  current,
  onPick,
}: {
  items: Choice<T>[];
  current: T;
  onPick: (id: T) => void;
}) {
  return (
    <div
      role="tablist"
      className={`grid gap-1 sm:flex sm:flex-wrap sm:gap-2 ${items.length > 4 ? "grid-cols-3" : "auto-cols-fr grid-flow-col"}`}
    >
      {items.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={id === current}
          onClick={() => onPick(id)}
          className={`min-h-11 rounded-control px-1 text-sm leading-tight font-extrabold sm:px-4 sm:text-base ${
            id === current ? "bg-primary text-on-primary" : "bg-surface-sunken"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** The doctor's line under the chart: the last value and its percentile. */
function Latest({ growth, indicator }: { growth: Growth; indicator: GrowthIndicator }) {
  const { lang, t } = useLang();
  const last = pointsOf(growth, indicator).at(-1);
  if (!last) return <p className="text-text-muted">{t("growth.none")}</p>;
  const z = zScoreOf(indicator, growth.sex, last.at, last.value);
  return (
    <p className="font-bold">
      {t(indicator === "weightForLength" ? "growth.latestForLength" : "growth.latest", {
        value: last.value.toFixed(1),
        length: last.at.toFixed(1),
        unit: t(`growth.unit${indicator}`),
        day: formatDay(lang, last.on),
        p: z === null ? "?" : Math.round(percentileOf(z)),
      })}
    </p>
  );
}

type ChildRef = { id: number; nameAr: string; nameEn: string | null };
type Props = { child: ChildRef; mode: Mode; markOn?: string };

/** The chart of one measurement; a child who has outgrown a sheet can still be shown on it (DR-75). */
function Sheets({ growth, indicator, child, mode, markOn }: Props & { growth: Growth; indicator: GrowthIndicator }) {
  const { lang, t } = useLang();
  const [picked, setPicked] = useState<Sheet["id"] | null>(null);
  const sheets = sheetsFor(indicator, ageInDays(growth.birthDate, localToday()));
  const marked = markOn ? ageInDays(growth.birthDate, markOn) : null;
  const sheet =
    sheets.find((s) => s.id === picked) ??
    sheets.find((s) => marked !== null && marked >= s.from && marked <= s.to) ??
    sheets[0];
  if (!sheet) return null;
  return (
    <>
      {sheets.length > 1 ? (
        <Tabs
          items={sheets.map(({ id }) => ({ id, label: t(`growth.sheet.${id}`) }))}
          current={sheet.id}
          onPick={setPicked}
        />
      ) : null}
      <GrowthChart
        growth={growth}
        indicator={indicator}
        sheet={sheet}
        markOn={markOn}
        labelled={mode === "doctor"}
        label={t("growth.chartLabel", { name: childName(lang, child), what: t(`growth.${indicator}`) })}
      />
      {sheet.id === "length" ? <p className="text-sm text-text-muted">{t("growth.lengthHint")}</p> : null}
    </>
  );
}

/** Weight for length is on the sheets for birth to 24 months only, so an older child is not offered it (DR-92). */
function offered(mode: Mode, growth: Growth | undefined): GrowthIndicator[] {
  const infant = growth && ageInDays(growth.birthDate, localToday()) <= INFANT_LAST_DAY;
  return mode === "doctor" && infant ? [...INDICATORS.doctor, "weightForLength"] : INDICATORS[mode];
}

/** `markOn` is the day of the visit it is shown in; that point stands out and the note under it says so. */
export function GrowthCard(props: Props) {
  const { child, mode, markOn } = props;
  const { t } = useLang();
  const [indicator, setIndicator] = useState<GrowthIndicator>("weight");
  const growth = useGrowth(child.id).data;
  const onSheets = indicator !== "head" && indicator !== "bmi";
  return (
    <Card title={mode === "doctor" ? t("growth.title") : undefined}>
      <div className="grid gap-3">
        <Tabs
          items={offered(mode, growth).map((id) => ({ id, label: t(`growth.${id}`) }))}
          current={indicator}
          onPick={setIndicator}
        />
        {growth ? <Sheets {...props} growth={growth} indicator={indicator} /> : null}
        {growth && mode === "doctor" ? <Latest growth={growth} indicator={indicator} /> : null}
        {markOn ? <p className="text-sm text-text-muted">{t("growth.marked")}</p> : null}
        {mode === "parent" ? <p>{t("growth.parentHint")}</p> : null}
        <p className="text-sm text-text-muted">{t(onSheets ? "growth.source" : "growth.sourceWho")}</p>
      </div>
    </Card>
  );
}
