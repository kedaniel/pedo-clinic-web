// The guardian's growth screens (growth.md, ui.md 4, E-Growth mock-up): a one-line summary, the height ruler
// with a giraffe, the latest height, weight and head, and the WHO curves one tap away. Never a percentile
// (Karen, 2026-12-09; the doctor may change this later).
import type { ChildSummary, Growth } from "@pedo/shared";
import { Avatar } from "../../design/art.tsx";
import { ButtonLink } from "../../design/button.tsx";
import { Card } from "../../design/card.tsx";
import { useGrowth } from "../../hooks/use-growth.ts";
import { useMyChildren } from "../../hooks/use-guardian.ts";
import { childFirstName, formatDay, useLang } from "../../i18n/i18n.ts";
import { GrowthCard } from "../growth/growth-card.tsx";
import { growthSummary, isRecent, latestOf, rulerMarks } from "../growth/growth-summary.ts";
import { HeightRuler } from "../growth/height-ruler.tsx";
import { Async, Page } from "./parts.tsx";
import { useSelectedChild } from "./selected-child.ts";

const today = () => new Date().toLocaleDateString("en-CA");

/** Shown when the newest measurement is over 30 days old: a calm amber nudge to come in, never an alarm. */
function CheckUpNudge({ name, on }: { name: string; on: string }) {
  const { lang, t } = useLang();
  return (
    <Card tone="attention">
      <p className="font-extrabold">{t("growth.lastMeasured", { day: formatDay(lang, on) })}</p>
      <p className="mb-3">{t("growth.checkUp", { name })}</p>
      <ButtonLink href="#/book" variant="secondary">
        {t("growth.book")}
      </ButtonLink>
    </Card>
  );
}

function Summary({ growth, name }: { growth: Growth; name: string }) {
  const { lang, t } = useLang();
  const summary = growthSummary(growth);
  const last = latestOf(growth, "height") ?? latestOf(growth, "weight");
  if (summary === "none" || !last) return <Card tone="sky">{t("growth.none")}</Card>;
  const recent = isRecent(last.on, today());
  return (
    <>
      <Card tone={summary === "typical" ? "mint" : "attention"}>
        <p className="text-xl font-black">
          {/* Over 30 days old, the card says it is about the last measurement (Karen, 2026-12-12). */}
          {summary === "typical" && !recent
            ? t("growth.typicalOldTitle", { name, day: formatDay(lang, last.on, false) })
            : t(`growth.${summary}Title`, { name })}
        </p>
        <p>{t(`growth.${summary}Body`, { name })}</p>
        {recent ? (
          <p className="mt-1 text-sm font-extrabold">{t("growth.measuredOn", { day: formatDay(lang, last.on) })}</p>
        ) : null}
      </Card>
      {recent ? null : <CheckUpNudge name={name} on={last.on} />}
    </>
  );
}

const TILES: ["height" | "weight" | "head", number][] = [
  ["height", 1],
  ["weight", 1],
  ["head", 1],
];

function Tiles({ growth }: { growth: Growth }) {
  const { lang, t } = useLang();
  return (
    <div className="grid grid-cols-3 gap-2">
      {TILES.map(([indicator, digits]) => {
        const last = latestOf(growth, indicator);
        return (
          <div key={indicator} className="rounded-card bg-surface p-3 shadow-sm">
            <p className="text-sm font-bold text-text-muted">{t(`growth.tile${indicator}`)}</p>
            <p className="text-lg font-black">
              {last ? `${last.value.toFixed(digits)} ${t(`growth.unit${indicator}`)}` : "–"}
            </p>
            {last ? <p className="text-sm text-text-muted">{formatDay(lang, last.on, false)}</p> : null}
          </div>
        );
      })}
    </div>
  );
}

function GrowthBody({ child }: { child: ChildSummary }) {
  const { lang, t } = useLang();
  const query = useGrowth(child.id);
  const name = childFirstName(lang, child);
  return (
    <Async query={query}>
      {(growth) => {
        const marks = rulerMarks(growth, today());
        const label = t("growth.rulerLabel", {
          name,
          marks: marks.map((m) => `${m.cm} ${t("growth.unitheight")}`).join(", ") || t("growth.none"),
        });
        return (
          <div className="grid gap-4">
            <Summary growth={growth} name={name} />
            <HeightRuler marks={marks} label={label} title={t("growth.rulerTitle", { name })} />
            {marks.length === 0 ? <p className="text-text-muted">{t("growth.noHeight")}</p> : null}
            <Tiles growth={growth} />
            <ButtonLink href="#/growth-chart" wide>
              {t("growth.fullChart")}
            </ButtonLink>
          </div>
        );
      }}
    </Async>
  );
}

export function GrowthScreen() {
  const { lang, t } = useLang();
  const children = useMyChildren();
  const current = useSelectedChild(children.data?.children);
  const title = current ? (
    <span className="flex items-center gap-2">
      <Avatar kind={current.avatar} colour={current.colour} size={48} />
      {t("growth.parentCard", { name: childFirstName(lang, current) })}
    </span>
  ) : (
    t("growth.title")
  );
  return (
    <Page title={title}>
      <Async query={children}>{() => (current ? <GrowthBody child={current} /> : null)}</Async>
    </Page>
  );
}

/** The WHO curves behind "See full chart". */
export function GrowthChartScreen() {
  const { t } = useLang();
  const children = useMyChildren();
  const current = useSelectedChild(children.data?.children);
  return (
    <Page title={t("growth.title")} back="#/growth">
      <Async query={children}>{() => (current ? <GrowthCard child={current} mode="parent" /> : null)}</Async>
    </Page>
  );
}
