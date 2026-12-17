import type { Drawing } from "@/flavors/raking/lib/garden/drawing";
import { cn } from "@/flavors/raking/lib/utils";

/**
 * The plate as a line drawing, from the same model the live scene renders:
 * the straight rows and the rings at their crests, each fading with
 * distance as the live gravel does, and the stones as filled silhouettes.
 * It is the poster, the reduced-motion and no-WebGL plate, and the print.
 */
export function PlateDrawing({
  drawing,
  id,
  className,
}: {
  drawing: Drawing;
  /** Unique per page: the gradients' ids. */
  id: string;
  className?: string;
}) {
  const { width, height, horizon } = drawing;
  const groundTop = horizon * height;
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
        <linearGradient id={`${id}-stone`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0" className="rl-stop-stone-lit" />
          <stop offset="0.6" className="rl-stop-stone" />
        </linearGradient>
      </defs>
      <rect
        x="0"
        y={groundTop}
        width={width}
        height={height - groundTop}
        fill={`url(#${id}-ground)`}
      />
      <g className="rl-crest">
        {drawing.rows.map((row, i) => (
          <path key={`r${i}`} d={row.d} strokeOpacity={row.opacity} />
        ))}
        {drawing.rings.map((ring, i) => (
          <path key={`g${i}`} d={ring.d} strokeOpacity={ring.opacity} />
        ))}
      </g>
      {drawing.focus ? (
        <path d={drawing.focus} className="rl-focus-ring" />
      ) : null}
      {drawing.stones.map((stone) => (
        <g key={stone.index}>
          <path d={stone.foot} className="rl-foot" />
          <path d={stone.outline} fill={`url(#${id}-stone)`} />
        </g>
      ))}
    </svg>
  );
}
