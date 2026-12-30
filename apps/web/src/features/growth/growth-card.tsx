// The growth chart with a tab per measurement (growth.md). The doctor gets every indicator and the last
// percentile; guardians get weight, length and head as curves with a plain explanation, never a percentile.
import { percentileOf, zScoreOf, type Growth, type GrowthIndicator } from "@pedo/shared";
import { useState } from "react";
import { Card } from "../../design/card.tsx";
import { useGrowth } from "../../hooks/use-growth.ts";
import { childName, formatDay, useLang } from "../../i18n/i18n.ts";
import { GrowthChart } from "./growth-chart.tsx";
import { ageInDays, pointsOf } from "./growth-models.ts";

type Mode = "doctor" | "parent";
const INDICATORS: Record<Mode, GrowthIndicator[]> = {
  doctor: ["weight", "height", "head", "bmi"],
  parent: ["weight", "height", "head"],
};

function localToday(): string {
  return new Date().toLocaleDateString("en-CA");
}

function Tabs({
  items,
  current,
  onPick,
}: {
  items: GrowthIndicator[];
  current: GrowthIndicator;
  onPick: (i: GrowthIndicator) => void;
}) {
  const { t } = useLang();
  return (
    // One row on a phone too, so Head sits beside Weight and Length (Karen, 2026-12-11).
    <div role="tablist" className="grid auto-cols-fr grid-flow-col gap-1 sm:flex sm:flex-wrap sm:gap-2">
      {items.map((i) => (
        <button
          key={i}
          type="button"
          role="tab"
          aria-selected={i === current}
          onClick={() => onPick(i)}
          className={`min-h-11 rounded-control px-2 text-sm leading-tight font-extrabold sm:px-4 sm:text-base ${
            i === current ? "bg-primary text-on-primary" : "bg-surface-sunken"
          }`}
        >
          {t(`growth.${i}`)}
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
  const [age, value] = last;
  const z = zScoreOf(indicator, growth.sex, age, value);
  const on = growth.measurements.find((m) => ageInDays(growth.birthDate, m.on) === age)?.on ?? growth.birthDate;
  return (
    <p className="font-bold">
      {t("growth.latest", {
        value: value.toFixed(1),
        unit: t(`growth.unit${indicator}`),
        day: formatDay(lang, on),
        p: z === null ? "?" : Math.round(percentileOf(z)),
      })}
    </p>
  );
}

type ChildRef = { id: number; nameAr: string; nameEn: string | null };

/** `markOn` is the day of the visit it is shown in; that point stands out and the note under it says so. */
export function GrowthCard({ child, mode, markOn }: { child: ChildRef; mode: Mode; markOn?: string }) {
  const { lang, t } = useLang();
  const query = useGrowth(child.id);
  const name = childName(lang, child);
  const [indicator, setIndicator] = useState<GrowthIndicator>("weight");
  const growth = query.data;
  return (
    <Card title={mode === "doctor" ? t("growth.title") : undefined}>
      <div className="grid gap-3">
        <Tabs items={INDICATORS[mode]} current={indicator} onPick={setIndicator} />
        {growth ? (
          <GrowthChart
            growth={growth}
            indicator={indicator}
            today={localToday()}
            markOn={markOn}
            labelled={mode === "doctor"}
            label={t("growth.chartLabel", { name, what: t(`growth.${indicator}`) })}
          />
        ) : null}
        {growth && mode === "doctor" ? <Latest growth={growth} indicator={indicator} /> : null}
        {markOn ? <p className="text-sm text-text-muted">{t("growth.marked")}</p> : null}
        {mode === "parent" ? <p>{t("growth.parentHint")}</p> : null}
        <p className="text-sm text-text-muted">{t("growth.source")}</p>
      </div>
    </Card>
  );
}
