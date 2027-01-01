// One growth chart sheet as an SVG (growth.md). The doctor sees the percentile lines labelled; guardians see the
// healthy range, lowest to highest line, as a soft band with the middle line, and no percentile numbers. Always left to right.
import { curveOf, linesFor, type Growth, type GrowthIndicator } from "@pedo/shared";
import { useLang } from "../../i18n/i18n.ts";
import { bottomTicks, pointsOf, valueTicks, type Point, type Sheet } from "./growth-models.ts";

const W = 480;
const H = 330;
const PAD = { left: 40, right: 46, top: 12, bottom: 34 };

type Props = {
  growth: Growth;
  indicator: GrowthIndicator;
  sheet: Sheet;
  labelled: boolean;
  label: string;
  /** The visit's day: its point is drawn bigger with a ring (DR-74). */
  markOn?: string;
};

function pathOf(points: [number, number][], x: (d: number) => number, y: (v: number) => number): string {
  return points.map(([d, v], i) => `${i ? "L" : "M"}${x(d).toFixed(1)} ${y(v).toFixed(1)}`).join("");
}

type Scale = { x: (d: number) => number; y: (v: number) => number };

function Axes({ sheet, min, max, x, y }: Scale & { sheet: Sheet; min: number; max: number }) {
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
      {bottomTicks(sheet).map(({ at, unit, n }) => (
        <text key={at} x={x(at)} y={H - 12} textAnchor="middle" className="fill-text-muted text-[13px]">
          {t(`growth.${unit}`, { n })}
        </text>
      ))}
    </>
  );
}

/** The child's own line and points; the visit's point is larger. */
function ChildPoints({ points, markOn, x, y }: Scale & { points: Point[]; markOn?: string }) {
  const path = points.map((p): [number, number] => [p.at, p.value]);
  return (
    <>
      <path d={pathOf(path, x, y)} fill="none" className="stroke-primary" strokeWidth={2.5} />
      {points.map(({ on, at, value }) => (
        <circle
          key={on}
          cx={x(at)}
          cy={y(value)}
          r={on === markOn ? 8 : 5}
          className={on === markOn ? "fill-butter stroke-primary" : "fill-primary stroke-surface"}
          strokeWidth={on === markOn ? 3 : 2}
        />
      ))}
    </>
  );
}

export function GrowthChart({ growth, indicator, sheet, labelled, label, markOn }: Props) {
  const { from, to } = sheet;
  const lines = linesFor(indicator, to).map((l) => ({
    ...l,
    points: curveOf(indicator, growth.sex, l.z, from, to, 80),
  }));
  const mine = pointsOf(growth, indicator).filter((p) => p.at >= from && p.at <= to);
  const values = [...lines.flatMap((l) => l.points.map(([, v]) => v)), ...mine.map((p) => p.value)];
  const [min, max] = [Math.min(...values) * 0.97, Math.max(...values) * 1.02];
  const x = (d: number) => PAD.left + ((d - from) / (to - from)) * (W - PAD.left - PAD.right);
  const y = (v: number) => H - PAD.bottom - ((v - min) / (max - min)) * (H - PAD.top - PAD.bottom);
  const low = lines[0]?.points ?? [];
  const high = lines.at(-1)?.points ?? [];
  const band = `${pathOf(low, x, y)}${pathOf([...high].reverse(), x, y).replace("M", "L")}Z`;
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} direction="ltr" className="h-auto w-full">
      <Axes sheet={sheet} min={min} max={max} x={x} y={y} />
      {labelled ? null : <path d={band} className="fill-mint" />}
      {lines.map((l, i) =>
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
              // Two columns, so the numbers of close lines do not overlap.
              <text
                x={W - PAD.right + 4 + (i % 2) * 20}
                y={y(l.points.at(-1)?.[1] ?? 0) + 4}
                className="fill-text-muted text-[13px]"
              >
                {l.p}
              </text>
            ) : null}
          </g>
        ) : null,
      )}
      <ChildPoints points={mine} markOn={markOn} x={x} y={y} />
    </svg>
  );
}
