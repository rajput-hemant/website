import type { EphemerisRow, Visibility } from "@/flavors/almanac/lib/almanac";
import { cn } from "@/flavors/almanac/lib/utils";

/**
 * The almanac's visibility diagram: a column per year, a band per role
 * across the months it was above the horizon, hatched while it still is.
 * Summarised as one image: the ephemeris table beside it carries the facts.
 */
export function VisibilityChart({
  chart,
  rows,
  className,
}: {
  chart: Visibility;
  rows: readonly EphemerisRow[];
  className?: string;
}) {
  const years = chart.to - chart.from + 1;
  const W = 1000;
  const rowH = 30;
  const top = 34;
  const H = top + chart.rows.length * rowH + 14;
  const names = new Map(rows.map((r) => [r.role.id, r.role.company]));
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`${chart.rows.length} ${chart.rows.length === 1 ? "role" : "roles"} charted from ${chart.from} to ${chart.to}; the table that follows lists each one.`}
      focusable="false"
      className={cn("block h-auto w-full overflow-visible", className)}
    >
      <defs>
        <pattern
          id="almanac-hatch"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="6" height="6" className="fill-ground" />
          <rect width="1.6" height="6" className="fill-accent" />
        </pattern>
      </defs>
      {Array.from({ length: years + 1 }, (_, i) => {
        const x = (i / years) * W;
        return (
          <g key={i}>
            <line
              x1={x}
              x2={x}
              y1={top - 8}
              y2={H}
              className="stroke-line-strong"
              strokeWidth={i === 0 || i === years ? 1.2 : 0.6}
            />
            {i < years ? (
              <text
                x={x + W / years / 2}
                y={top - 14}
                textAnchor="middle"
                className="fill-faint text-[15px] figures"
              >
                {chart.from + i}
              </text>
            ) : null}
          </g>
        );
      })}
      <line
        x1={0}
        x2={W}
        y1={top - 8}
        y2={top - 8}
        className="stroke-ink"
        strokeWidth={1.4}
      />
      {chart.rows.map((row, i) => {
        const y = top + i * rowH;
        const x1 = row.start * W;
        const x2 = row.end * W;
        const name = names.get(row.id) ?? "";
        // After the band when the name fits there, else before it, else
        // inside it on the ground colour: never past the chart's edge.
        const room = name.length * 7.6 + 8;
        const side =
          x2 + room <= W ? "after" : x1 - room >= 0 ? "before" : "inside";
        return (
          <g key={row.id}>
            <line
              x1={0}
              x2={W}
              y1={y + rowH - 4}
              y2={y + rowH - 4}
              className="stroke-line"
              strokeWidth={0.6}
            />
            <rect
              x={x1}
              y={y + 6}
              width={Math.max(3, x2 - x1)}
              height={rowH - 14}
              className={row.current ? "stroke-accent" : "fill-ink stroke-ink"}
              fill={row.current ? "url(#almanac-hatch)" : undefined}
              strokeWidth={1}
            />
            <text
              x={
                side === "after" ? x2 + 8 : side === "before" ? x1 - 8 : x1 + 8
              }
              y={y + rowH / 2 + 3}
              textAnchor={side === "before" ? "end" : "start"}
              className={cn(
                "text-[15px] italic",
                side === "inside"
                  ? "fill-ground stroke-ink [stroke-width:3px] [paint-order:stroke]"
                  : "fill-soft"
              )}
              style={{ fontFamily: "var(--font-italic)" }}
            >
              {name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
