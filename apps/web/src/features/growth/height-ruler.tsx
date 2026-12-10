// The guardian's height ruler (ui.md 4): a measuring stick with a pill per visit and the newest one marked
// "now", beside a decorative giraffe. Token colours only, so it follows light and dark. The geometry stays
// left to right in Arabic too, like a real ruler on the wall (Ar-Growth mock-up).
import { useLang } from "../../i18n/i18n.ts";
import { rulerRange, spreadLabels, type RulerMark } from "./growth-summary.ts";

const W = 339;
const TOP = 30;
const BOTTOM = 330;

function Giraffe() {
  return (
    <g transform="translate(200 150) scale(.62)" aria-hidden="true">
      <rect x="40" y="200" width="16" height="84" rx="8" className="fill-butter" />
      <rect x="74" y="200" width="16" height="84" rx="8" className="fill-butter" />
      <ellipse cx="66" cy="200" rx="44" ry="30" className="fill-butter" />
      <path d="M78 180L92 40" className="stroke-butter" strokeWidth="26" strokeLinecap="round" />
      <ellipse cx="100" cy="34" rx="26" ry="18" className="fill-butter" />
      <circle cx="104" cy="28" r="3.5" className="fill-text" />
      <path d="M86 14v-12M96 12v-12" className="stroke-on-attention" strokeWidth="4" strokeLinecap="round" />
      <g className="fill-on-attention" opacity="0.3">
        <circle cx="50" cy="194" r="7" />
        <circle cx="76" cy="206" r="6" />
        <circle cx="88" cy="110" r="5" />
        <circle cx="84" cy="150" r="6" />
        <circle cx="94" cy="72" r="4" />
      </g>
      <path d="M118 40q6 3 0 6" className="stroke-text" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Scale({ low, high, y }: { low: number; high: number; y: (cm: number) => number }) {
  const ticks = [];
  for (let cm = low; cm <= high; cm += 1) {
    const size = cm % 10 === 0 ? 20 : cm % 5 === 0 ? 13 : 6;
    ticks.push(
      <path key={cm} d={`M0 ${y(cm)}h${size}`} className="stroke-text-muted" strokeWidth={size > 6 ? 2 : 1} />,
    );
    if (cm % 10 === 0) {
      ticks.push(
        <text key={`t${cm}`} x="23" y={y(cm) + 5} className="fill-text-muted text-[12px] font-extrabold">
          {cm}
        </text>,
      );
    }
  }
  return <>{ticks}</>;
}

function Pill({ mark, y, labelY }: { mark: RulerMark; y: number; labelY: number }) {
  const { lang, t } = useLang();
  const age =
    mark.months < 24
      ? t("growth.pillMonths", { n: mark.months })
      : t("growth.pillYears", { n: Math.floor(mark.months / 12) });
  const text = mark.now ? t("growth.pillNow", { cm: mark.cm }) : t("growth.pill", { age, cm: mark.cm });
  return (
    <g>
      <path
        d={`M0 ${y}h44L56 ${labelY}h84`}
        fill="none"
        className={mark.now ? "stroke-primary" : "stroke-border"}
        strokeWidth="3"
        strokeDasharray={mark.now ? undefined : "5 5"}
      />
      <circle cx="44" cy={y} r="5" className={mark.now ? "fill-primary" : "fill-text-muted"} />
      <rect
        x="56"
        y={labelY - 15}
        width="100"
        height="30"
        rx="15"
        className={mark.now ? "fill-primary" : "fill-surface stroke-border"}
        strokeWidth="1.5"
      />
      <text
        x="106"
        y={labelY + 5}
        textAnchor="middle"
        direction={lang === "ar" ? "rtl" : "ltr"}
        className={`text-[13px] font-black ${mark.now ? "fill-on-primary" : "fill-text"}`}
      >
        {text}
      </text>
    </g>
  );
}

export function HeightRuler({ marks, label, title }: { marks: RulerMark[]; label: string; title: string }) {
  const [low, high] = rulerRange(marks);
  const y = (cm: number) => BOTTOM - ((cm - low) * (BOTTOM - TOP)) / (high - low);
  const labels = spreadLabels(
    marks.map((m) => y(m.cm)),
    34,
  );
  return (
    <svg viewBox={`0 0 ${W} 350`} role="img" aria-label={label} className="w-full" direction="ltr">
      <rect x="0" y="20" width="44" height="320" rx="10" className="fill-butter" opacity="0.45" />
      <Scale low={low} high={high} y={y} />
      <Giraffe />
      {marks.map((m, i) => (
        <Pill key={`${m.months}-${m.cm}`} mark={m} y={y(m.cm)} labelY={labels[i] ?? y(m.cm)} />
      ))}
      <path d={`M0 340h${W}`} className="stroke-mint" strokeWidth="8" strokeLinecap="round" />
      <text x={W} y="30" textAnchor="end" className="fill-text-muted text-[12px] font-extrabold">
        {title}
      </text>
    </svg>
  );
}
