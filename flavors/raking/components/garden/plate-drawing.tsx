import type { Drawing } from "@/flavors/raking/lib/garden/drawing";
import { stonesBox } from "@/flavors/raking/lib/garden/stones-box";
import { cn } from "@/flavors/raking/lib/utils";

/**
 * The plate as a drawing, from the same model the live scene renders: the
 * raked crests as soft ridges (a shadow under each, a lit edge over it),
 * each fading with distance as the live gravel does, and the stones lit
 * from the same sun as the scene's afternoon, with the shadows they cast.
 * It is the poster, the reduced-motion and no-WebGL plate, and the print.
 */
export function PlateDrawing({
  drawing,
  id,
  grain = false,
  className,
}: {
  drawing: Drawing;
  /** Unique per page: the gradients', filters' and clips' ids. */
  id: string;
  /**
   * Weathering on the stones, as the live rock's mottling: a fine noise
   * laid over every stone at once (the stone plan, seen close).
   */
  grain?: boolean;
  className?: string;
}) {
  const { width, height, horizon, px } = drawing;
  const groundTop = horizon * height;
  const ridges = `${id}-ridges`;
  const r = (n: number) => Math.round(n * 100) / 100;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid slice"
      className={cn("block size-full", className)}
      aria-hidden
      focusable="false"
    >
      <defs>
        <linearGradient
          id={`${id}-ground`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1={groundTop}
          x2="0"
          y2={height}
        >
          <stop offset="0" className="rl-stop-ground" />
          <stop offset="0.45" className="rl-stop-gravel" />
          <stop offset="1" className="rl-stop-gravel" />
        </linearGradient>
        {/* Soft edges, sized to a screen pixel at the plate's usual size. */}
        <filter id={`${id}-ridge`} x="-2%" y="-2%" width="104%" height="104%">
          <feGaussianBlur stdDeviation={r(px * 0.9)} />
        </filter>
        <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={r(px * 5)} />
        </filter>
        <filter id={`${id}-cast`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={r(px * 3.4)} />
        </filter>
        <g id={ridges} fill="none">
          {drawing.rows.map((row, i) => (
            <path
              key={`r${i}`}
              d={row.d}
              strokeOpacity={row.opacity}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {drawing.rings.map((ring, i) => (
            <path
              key={`g${i}`}
              d={ring.d}
              strokeOpacity={ring.opacity}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </g>
        {drawing.stones.map((stone) => (
          <clipPath key={stone.index} id={`${id}-clip${stone.index}`}>
            <path d={stone.outline} />
          </clipPath>
        ))}
        {grain ? (
          <>
            <clipPath id={`${id}-rock`}>
              {drawing.stones.map((stone) => (
                <path key={stone.index} d={stone.outline} />
              ))}
            </clipPath>
            <filter
              id={`${id}-grain`}
              x="0"
              y="0"
              width="100%"
              height="100%"
              colorInterpolationFilters="sRGB"
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency={r(0.11 / px)}
                numOctaves={3}
                seed={7}
              />
              <feColorMatrix values="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 0 0 1" />
            </filter>
          </>
        ) : null}
      </defs>
      {groundTop > 0 ? (
        <rect x="0" y="0" width={width} height={groundTop} className="rl-sky" />
      ) : null}
      <rect
        x="0"
        y={groundTop}
        width={width}
        height={height - groundTop}
        fill={`url(#${id}-ground)`}
      />
      {/* Each crest: the trough's shade below it, its lit edge above. */}
      <use
        href={`#${ridges}`}
        className="rl-ridge-shade"
        transform={`translate(0 ${r(px * 1.3)})`}
        filter={`url(#${id}-ridge)`}
      />
      <use
        href={`#${ridges}`}
        className="rl-ridge-lit"
        transform={`translate(0 ${r(-px * 0.8)})`}
        filter={`url(#${id}-ridge)`}
      />
      <use href={`#${ridges}`} className="rl-ridge" />
      {drawing.focus ? (
        <path d={drawing.focus} className="rl-focus-ring" />
      ) : null}
      {drawing.stones.map((stone) => (
        <g key={stone.index}>
          <path
            d={stone.cast}
            className="rl-cast"
            filter={`url(#${id}-cast)`}
          />
          <path d={stone.foot} className="rl-foot" />
          <path d={stone.outline} className="rl-stone" />
          <g clipPath={`url(#${id}-clip${stone.index})`}>
            <g filter={`url(#${id}-soft)`}>
              {stone.lit.map((d, i) => (
                <path key={i} d={d} className="rl-stone-lit" />
              ))}
            </g>
          </g>
        </g>
      ))}
      {grain ? (
        <g clipPath={`url(#${id}-rock)`} className="rl-stone-weather">
          {/* Only the stones' own box, so the noise is not worked out plate-wide. */}
          <rect {...stonesBox(drawing.stones)} filter={`url(#${id}-grain)`} />
        </g>
      ) : null}
    </svg>
  );
}
