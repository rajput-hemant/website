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
  at,
  up,
  narrow = false,
  className,
}: {
  chart: Visibility;
  rows: readonly EphemerisRow[];
  /** Where the transit needle stands, 0 to 1 across the chart. */
  at?: number;
  /** Roles above the horizon at the needle, lit. */
  up?: ReadonlySet<string>;
  /**
   * The phone's cut: the same chart drawn to be shrunk to a phone's width,
   * each band with its name set above it at a size that still reads.
   */
  narrow?: boolean;
  className?: string;
}) {
  const years = chart.to - chart.from + 1;
  const W = 1000;
  const rowH = narrow ? 92 : 30;
  const top = narrow ? 62 : 34;
  // The bar's place in its row, and the name's size.
  const barY = narrow ? 50 : 6;
  const barH = narrow ? 24 : rowH - 14;
  const nameSize = narrow ? 34 : 15;
  const hatch = narrow ? "almanac-hatch-narrow" : "almanac-hatch";
  const H = top + chart.rows.length * rowH + 14;
  const names = new Map(rows.map((r) => [r.role.id, r.role.company]));
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`${chart.rows.length} ${chart.rows.length === 1 ? "role" : "roles"} charted from ${chart.from} to ${chart.to}; the table that follows lists each one.`}
      focusable="false"
      data-cut={narrow ? "narrow" : "wide"}
      className={cn(
        "almanac-vis block h-auto w-full overflow-visible",
        className
      )}
    >
      <defs>
        <pattern
          id={hatch}
          width={narrow ? 14 : 6}
          height={narrow ? 14 : 6}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect
            width={narrow ? 14 : 6}
            height={narrow ? 14 : 6}
            className="fill-ground"
          />
          <rect
            width={narrow ? 4 : 1.6}
            height={narrow ? 14 : 6}
            className="fill-accent"
          />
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
              strokeWidth={
                (i === 0 || i === years ? 1.2 : 0.6) * (narrow ? 2 : 1)
              }
            />
            {i < years ? (
              <text
                x={x + W / years / 2}
                y={top - 14}
                textAnchor="middle"
                className={cn(
                  "fill-faint figures",
                  narrow ? "text-[34px]" : "text-[15px]"
                )}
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
        strokeWidth={narrow ? 3 : 1.4}
      />
      {chart.rows.map((row, i) => {
        const y = top + i * rowH;
        const x1 = row.start * W;
        const x2 = row.end * W;
        const name = names.get(row.id) ?? "";
        // After the band when the name fits there, else before it, else
        // inside it on the ground colour: never past the chart's edge. On
        // the phone's cut the name sits over the band, from its start.
        // Measured at the larger of the screen's size and paper's (18), so
        // a name printed at 8pt still keeps to its side.
        const room = name.length * Math.max(nameSize, 18) * 0.5 + 8;
        const side = narrow
          ? "over"
          : x2 + room <= W
            ? "after"
            : x1 - room >= 0
              ? "before"
              : "inside";
        const nameX =
          side === "over"
            ? Math.max(0, Math.min(x1, W - room))
            : side === "after"
              ? x2 + 8
              : side === "before"
                ? x1 - 8
                : x1 + 8;
        return (
          <g key={row.id}>
            <line
              x1={0}
              x2={W}
              y1={y + rowH - 4}
              y2={y + rowH - 4}
              className="stroke-line"
              strokeWidth={narrow ? 1.4 : 0.6}
            />
            <rect
              x={x1}
              y={y + barY}
              width={Math.max(3, x2 - x1)}
              height={barH}
              className={
                up?.has(row.id)
                  ? "fill-accent stroke-accent"
                  : row.current
                    ? "stroke-accent"
                    : "fill-ink stroke-ink"
              }
              fill={
                row.current && !up?.has(row.id) ? `url(#${hatch})` : undefined
              }
              strokeWidth={narrow ? 2 : 1}
            />
            <text
              x={nameX}
              y={side === "over" ? y + barY - 12 : y + rowH / 2 + 3}
              textAnchor={side === "before" ? "end" : "start"}
              fontSize={nameSize}
              className={cn(
                "italic",
                side === "inside"
                  ? "fill-ground stroke-ink [stroke-width:3px] [paint-order:stroke]"
                  : up?.has(row.id)
                    ? "fill-ink"
                    : "fill-soft"
              )}
              style={{ fontFamily: "var(--font-italic)" }}
            >
              {name}
            </text>
          </g>
        );
      })}
      {at !== undefined ? (
        <g className="transit-needle">
          <line
            x1={at * W}
            x2={at * W}
            y1={top - 22}
            y2={H}
            className="stroke-accent"
            strokeWidth={narrow ? 3.5 : 1.6}
          />
          <path
            d={
              narrow
                ? `M${at * W} ${top - 8}l-16 -26h32Z`
                : `M${at * W} ${top - 8}l-7 -12h14Z`
            }
            className="fill-accent"
          />
        </g>
      ) : null}
    </svg>
  );
}
