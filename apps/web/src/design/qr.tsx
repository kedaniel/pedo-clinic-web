// A QR code drawn as one SVG path from the uqr matrix (the package Karen approved on 2026-12-09). Always dark on
// white, in light and dark themes alike, because phone cameras read that most reliably.
import { encode } from "uqr";

function pathOf(data: boolean[][]): string {
  const parts: string[] = [];
  data.forEach((row, y) => row.forEach((on, x) => on && parts.push(`M${x} ${y}h1v1h-1z`)));
  return parts.join("");
}

export function QrCode({ value, label, size = 192 }: { value: string; label: string; size?: number }) {
  const { data, size: n } = encode(value, { ecc: "M", border: 2 });
  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`0 0 ${n} ${n}`}
      shapeRendering="crispEdges"
      className="rounded-card"
    >
      <rect width={n} height={n} fill="#ffffff" />
      <path d={pathOf(data)} fill="#000000" />
    </svg>
  );
}
