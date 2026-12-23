import type { PlateLayout } from "@/flavors/almanac/lib/plate";
import { PLATE_H, PLATE_W } from "@/flavors/almanac/lib/plate";

const f = (n: number) => n.toFixed(1);

/**
 * The atlas plate drawn flat: the graticule, the equator and the dashed
 * ecliptic, every field star to the limiting magnitude, the figures with
 * their lines, and the figure names. The same layout the live sky draws,
 * so it is the poster until WebGL is ready, the whole sky without it, and
 * what prints.
 */
export function PlateSvg({
  layout,
  selected,
  lit = -1,
}: {
  layout: PlateLayout;
  /** Catalogue index of the centred figure, or -1. */
  selected: number;
  lit?: number;
}) {
  const on = (con: number) =>
    con === selected || con === lit ? "" : undefined;
  return (
    <svg
      viewBox={`0 0 ${PLATE_W} ${PLATE_H}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      focusable="false"
      className="plate-svg block h-full w-full"
    >
      <path className="grid" d={layout.grid} />
      <path className="ecliptic" d={layout.ecliptic} />
      <path className="equator" d={layout.equator} />
      <path className="bounds" d={layout.bounds} />
      <g className="field">
        {layout.field.map((s, i) => (
          <circle
            key={i}
            cx={f(s.x)}
            cy={f(s.y)}
            r={f(Math.max(0.6, s.r))}
            opacity={Math.min(1, Math.max(0.38, s.r * 0.64)).toFixed(2)}
          />
        ))}
      </g>
      <g>
        {layout.lines.map((l, i) => (
          <line
            key={i}
            className="figure-line"
            data-on={on(l.con)}
            x1={f(l.x1)}
            y1={f(l.y1)}
            x2={f(l.x2)}
            y2={f(l.y2)}
          />
        ))}
      </g>
      <g>
        {layout.stars.map((s, i) => (
          <circle
            key={i}
            className="figure-star"
            data-on={on(s.con)}
            cx={f(s.x)}
            cy={f(s.y)}
            r={f(Math.max(0.7, s.r))}
          />
        ))}
      </g>
      <g className="mags">
        {layout.mags.map((m, i) => (
          <text key={i} x={f(m.x + m.r + 5)} y={f(m.y - m.r - 3)}>
            {m.text}
          </text>
        ))}
      </g>
      {(
        [
          ["labels-wide", layout.labels],
          ["labels-square", layout.squareLabels],
        ] satisfies [string, PlateLayout["labels"]][]
      ).map(([set, labels]) => (
        <g key={set} className={set}>
          {labels.map((label) => (
            <text
              key={label.con}
              className="label"
              data-on={label.con === selected ? "" : undefined}
              x={f(label.x)}
              y={f(label.y)}
            >
              {label.name}
            </text>
          ))}
        </g>
      ))}
    </svg>
  );
}
