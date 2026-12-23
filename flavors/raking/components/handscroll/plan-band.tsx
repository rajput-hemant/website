import type { Band } from "@/flavors/raking/lib/garden/band";
import { figureOf } from "@/flavors/raking/lib/garden/model";
import { cn, cssVars } from "@/flavors/raking/lib/utils";

/** The shadow is the outline laid down at these shares of its length. */
const CAST_STEPS = [0.2, 0.4, 0.6, 0.8, 1];

/**
 * The garden seen from above as a scroll's band: long raked rows parting
 * round each stone, the stones lit from the hour's side and their shadows
 * cast away from it (`--rl-cast-*`, from SunSync). Decorative: the panels
 * below carry every word.
 */
export function PlanBand({
  band,
  focus,
  className,
  align = "start",
}: {
  band: Band;
  /** The stone the page is about, ringed in the accent. */
  focus: number;
  className?: string;
  /** Which end stays in view when the band is cropped: its start, or its middle. */
  align?: "start" | "middle";
}) {
  return (
    <svg
      viewBox={`0 0 ${band.width} ${band.height}`}
      preserveAspectRatio={
        align === "start" ? "xMinYMid slice" : "xMidYMid slice"
      }
      aria-hidden
      focusable="false"
      className={cn("rl-band", className)}
    >
      <rect
        width={band.width}
        height={band.height}
        className="rl-band-ground"
      />
      <g className="rl-band-rows">
        {band.rows.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g className="rl-band-rings">
        {band.rings.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      {band.islands.map((island) => (
        <g
          key={`${island.kind}-${island.x}`}
          className="rl-band-island"
          data-kind={island.kind}
        >
          <path d={island.outline} className="rl-band-island-body" />
          {island.clumps.map(([x, y, r]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
          ))}
        </g>
      ))}
      {band.marks.map((mark) => (
        <text
          key={`${mark.text}-${mark.x}`}
          x={mark.x}
          y={mark.y}
          className="rl-band-mark"
        >
          {mark.text}
        </text>
      ))}
      {band.tools.map((tool, i) => (
        <g
          key={i}
          className="rl-band-tool"
          style={cssVars({ "--rise": String(tool.rise) })}
        >
          <g className="rl-band-cast">
            {CAST_STEPS.map((k) => (
              <path
                key={k}
                d={`${tool.handle}${tool.head}`}
                style={cssVars({ "--k": String(k) })}
              />
            ))}
          </g>
          <path d={tool.handle} className="rl-band-wood" />
          <path d={`${tool.head}${tool.teeth}`} className="rl-band-wood-dark" />
        </g>
      ))}
      {band.stones.map((s) => (
        <g
          key={s.index}
          className="rl-band-stone"
          data-focus={s.index === focus ? "" : undefined}
          style={cssVars({ "--rise": String(s.rise) })}
        >
          <g className="rl-band-cast">
            {CAST_STEPS.map((k) => (
              <path
                key={k}
                d={s.outline}
                style={cssVars({ "--k": String(k) })}
              />
            ))}
          </g>
          <path d={s.outline} className="rl-band-body" />
          <path d={s.top} className="rl-band-top" />
          <text x={s.x + s.r + 8} y={s.y - s.r - 6} className="rl-band-figure">
            {figureOf(s.index)}
          </text>
        </g>
      ))}
    </svg>
  );
}
