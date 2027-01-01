// The WHO growth chart as one SVG (growth.md). The doctor sees the five percentile lines labelled; guardians see
// the healthy range as a soft band with the middle line, and no percentile numbers. Always left to right.
import { curveOf, PERCENTILE_LINES, type Growth, type GrowthIndicator } from "@pedo/shared";
import { useLang } from "../../i18n/i18n.ts";
import { ageInDays, ageTicks, pointsOf, valueTicks, windowFor } from "./growth-models.ts";

const W = 480;
const H = 330;
const PAD = { left: 40, right: 30, top: 12, bottom: 34 };

type Props = {
  growth: Growth;
  indicator: GrowthIndicator;
  today: string;
  labelled: boolean;
  label: string;
  /** The visit's day: its point is drawn bigger with a ring (DR-74). */
  markOn?: string;
};

function pathOf(points: [number, number][], x: (d: number) => number, y: (v: number) => number): string {
  return points.map(([d, v], i) => `${i ? "L" : "M"}${x(d).toFixed(1)} ${y(v).toFixed(1)}`).join("");
}

type Scale = { x: (d: number) => number; y: (v: number) => number };

function Axes({ from, to, min, max, x, y }: Scale & { from: number; to: number; min: number; max: number }) {
  const { t } = useLang();
  return (
    <>
      {valueTicks(min, max).map((v) => (
        <g key={v}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className="stroke-border" strokeWidth={0.5} />
          <text x={PAD.left - 6} y={y(v) + 4} textAnchor="end" className="fill-text-muted text-[13px]">
            {v}
          </text>
        </g>
      ))}
      {ageTicks([from, to]).map(({ day, months }) => (
        <text key={day} x={x(day)} y={H - 12} textAnchor="middle" className="fill-text-muted text-[13px]">
          {to <= 730 ? t("growth.months", { n: months }) : t("growth.years", { n: months / 12 })}
        </text>
      ))}
    </>
  );
}

export function GrowthChart({ growth, indicator, today, labelled, label, markOn }: Props) {
  const [from, to] = windowFor(indicator, ageInDays(growth.birthDate, today));
  const lines = PERCENTILE_LINES.map((l) => ({ ...l, points: curveOf(indicator, growth.sex, l.z, from, to, 80) }));
  const mine = pointsOf(growth, indicator).filter(([d]) => d >= from && d <= to);
  const values = [...lines.flatMap((l) => l.points.map(([, v]) => v)), ...mine.map(([, v]) => v)];
  const [min, max] = [Math.min(...values) * 0.97, Math.max(...values) * 1.02];
  const marked = markOn ? ageInDays(growth.birthDate, markOn) : null;
  const x = (d: number) => PAD.left + ((d - from) / (to - from)) * (W - PAD.left - PAD.right);
  const y = (v: number) => H - PAD.bottom - ((v - min) / (max - min)) * (H - PAD.top - PAD.bottom);
  const low = lines[0]?.points ?? [];
  const high = lines.at(-1)?.points ?? [];
  const band = `${pathOf(low, x, y)}${pathOf([...high].reverse(), x, y).replace("M", "L")}Z`;
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} direction="ltr" className="h-auto w-full">
      <Axes from={from} to={to} min={min} max={max} x={x} y={y} />
      {labelled ? null : <path d={band} className="fill-mint" />}
      {lines.map((l) =>
        labelled || l.p === 50 ? (
          <g key={l.p}>
            <path
              d={pathOf(l.points, x, y)}
              fill="none"
              className="stroke-border"
              strokeOpacity={0.7}
              strokeWidth={l.p === 50 ? 2 : 1}
              strokeDasharray={l.p === 50 || labelled ? undefined : "4 4"}
            />
            {labelled ? (
              <text x={W - PAD.right + 4} y={y(l.points.at(-1)?.[1] ?? 0) + 4} className="fill-text-muted text-[13px]">
                {l.p}
              </text>
            ) : null}
          </g>
        ) : null,
      )}
      <path d={pathOf(mine, x, y)} fill="none" className="stroke-primary" strokeWidth={2.5} />
      {mine.map(([d, v]) => (
        <circle
          key={d}
          cx={x(d)}
          cy={y(v)}
          r={d === marked ? 8 : 5}
          className={d === marked ? "fill-butter stroke-primary" : "fill-primary stroke-surface"}
          strokeWidth={d === marked ? 3 : 2}
        />
      ))}
    </svg>
  );
}
