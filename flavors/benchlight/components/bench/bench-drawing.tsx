import {
  fillName,
  signNo,
  X_HEIGHT_MM,
  type Sign,
} from "@/flavors/benchlight/lib/neon/sign";
import { benchDrawingOf } from "@/flavors/benchlight/lib/neon/svg";
import { cn } from "@/flavors/benchlight/lib/utils";

/** Paint (blockout) on glass, in either light: a satin black. */
const PAINT = "#16171a";

/** Runs of spaces kept as the pattern's canvas sets them (SVG collapses them). */
const spaced = (text: string) =>
  text.replace(/ {2,}/g, (m) => "\u00a0".repeat(m.length));

/**
 * A sign on its pattern as the live bench shows it: the same eye, the same
 * 3D centre line (drops and electrodes included), projected, and framed as
 * the camera frames it (`xMidYMid meet` is the camera's zoom), so the live
 * bench lands on the drawing at the hand-off. The paper's pattern lies
 * beneath: guides, the charcoal centre line with its back-bends dashed,
 * the electrode rings, and the job written on it where the stage is wide
 * enough to read it. Lit or cold is the CSS's (`--bn-lit`), as on a card.
 */
export function BenchDrawing({
  sign,
  uid,
  item,
  focused = false,
  phone = false,
  className,
}: {
  sign: Sign;
  /** Unique on the page: the drawing's paths are named from it. */
  uid: string;
  item?: string;
  focused?: boolean;
  /** The sign a phone's bench opens on. */
  phone?: boolean;
  className?: string | undefined;
}) {
  const d = benchDrawingOf(sign);
  const t = d.tube;
  const id = (i: number, part: string) => `${uid}-${i}-${part}`;
  return (
    <svg
      viewBox={d.viewBox}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
      focusable="false"
      data-scene-item={item}
      data-focus={focused ? "" : undefined}
      data-phone={phone ? "" : undefined}
      className={cn("bn-sign", className)}
    >
      <defs>
        <filter
          id={id(0, "glow")}
          filterUnits="userSpaceOnUse"
          {...d.bounds}
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation={t * 1.15} />
        </filter>
        <filter
          id={id(0, "glow-day")}
          filterUnits="userSpaceOnUse"
          {...d.bounds}
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation={t * 0.7} />
        </filter>
        {d.units.map((u, i) => (
          <g key={i}>
            <path id={id(i, "l")} d={u.lit} />
            {u.back ? <path id={id(i, "b")} d={u.back} /> : null}
          </g>
        ))}
      </defs>
      <g className="bn-guides" fill="none" strokeWidth={d.pen * 0.55}>
        {d.guides.map((g, i) => (
          <line key={i} x1={g.x1} x2={g.x2} y1={g.y} y2={g.y} />
        ))}
      </g>
      <g
        className="bn-pattern"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={d.pen}
      >
        {d.units.map((u, i) => (
          <g key={i}>
            <path d={u.line} />
            {u.dashed ? (
              <path d={u.dashed} strokeDasharray={d.dash.join(" ")} />
            ) : null}
            {u.rings.map((r, k) => (
              <ellipse key={k} cx={r.cx} cy={r.cy} rx={r.rx} ry={r.ry} />
            ))}
          </g>
        ))}
      </g>
      <g className="bn-job" fontSize={d.job.size}>
        <text x={d.job.x} y={d.job.y - d.job.lead}>
          {spaced(
            `X-HT ${X_HEIGHT_MM} MM   ${sign.stats.electrodes} ELECTRODES   SEEN FROM THE FACE`
          )}
        </text>
        <text x={d.job.x} y={d.job.y}>
          {spaced(
            `No. ${signNo(sign.index)}   ${sign.diameter} MM   ${fillName(sign.fill).toUpperCase()}`
          )}
        </text>
      </g>
      {/* The glass and its fittings: on a bending bench, laid from the left. */}
      <g className="bn-glass">
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {d.units.map((u, i) => (
            <g key={i}>
              <path d={u.leads} className="bn-lead" strokeWidth={t * 0.18} />
              <path
                d={u.housings}
                className="bn-sleeve"
                strokeWidth={d.housing}
              />
            </g>
          ))}
        </g>
        {/*
         * Cold: clear glass, as the live bench draws it. The walls read
         * where the eye crosses most glass; the middle shows the paper
         * through a faint tint of the glass; satin black paint where the
         * tube runs behind.
         */}
        <g
          className="bn-cold"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {d.units.map((u, i) => (
            <g key={i}>
              <use
                href={`#${id(i, "l")}`}
                className="bn-glass-wall"
                strokeOpacity={0.62}
                strokeWidth={t}
              />
              <use
                href={`#${id(i, "l")}`}
                className="bn-glass-through"
                strokeWidth={t * 0.6}
              />
              <use
                href={`#${id(i, "l")}`}
                stroke={u.fill.cold}
                strokeOpacity={0.35}
                strokeWidth={t * 0.6}
              />
              {u.back ? (
                <use
                  href={`#${id(i, "b")}`}
                  stroke={PAINT}
                  strokeWidth={t * 1.04}
                  className="bn-paint"
                />
              ) : null}
              <use
                href={`#${id(i, "l")}`}
                stroke="#ffffff"
                strokeOpacity={0.85}
                className="bn-glint"
                strokeWidth={t * 0.14}
                transform={`translate(${-t * 0.14} ${-t * 0.16})`}
              />
            </g>
          ))}
        </g>
        {/*
         * Lit: the halo first, then the paint over it (painted glass stays
         * black when the gas is lit, as on the live bench), then the gas
         * and its core.
         */}
        <g
          className="bn-hot"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {d.units.map((u, i) => (
            <g key={i}>
              <use
                href={`#${id(i, "l")}`}
                stroke={u.fill.lit}
                strokeOpacity={0.75}
                strokeWidth={t * 2.4}
                filter={`url(#${id(0, "glow")})`}
                className="bn-halo-night"
              />
              <use
                href={`#${id(i, "l")}`}
                stroke={u.fill.lit}
                strokeOpacity={0.7}
                strokeWidth={t * 1.6}
                filter={`url(#${id(0, "glow-day")})`}
                className="bn-halo-day"
              />
            </g>
          ))}
          {d.units.map((u, i) =>
            u.back ? (
              <use
                key={i}
                href={`#${id(i, "b")}`}
                stroke={PAINT}
                strokeWidth={t * 1.04}
                className="bn-paint"
              />
            ) : null
          )}
          {d.units.map((u, i) => (
            <g key={i}>
              <use
                href={`#${id(i, "l")}`}
                stroke={u.fill.lit}
                strokeWidth={t}
              />
              <use
                href={`#${id(i, "l")}`}
                stroke={u.fill.core}
                strokeWidth={t * 0.42}
              />
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}
