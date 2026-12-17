import type { Stone } from "@/flavors/raking/lib/garden/stones";
import { cn } from "@/flavors/raking/lib/utils";

/**
 * One stone seen from above, with the rings raked round it: its footprint
 * turned as it lies in the garden. A key mark, drawn from the same stone.
 */
export function StoneGlyph({
  stone,
  className,
}: {
  stone: Pick<Stone, "rx" | "rz" | "angle">;
  className?: string;
}) {
  const scale = 7.5 / Math.max(stone.rx, stone.rz);
  const rx = stone.rx * scale;
  const rz = stone.rz * scale;
  const deg = (stone.angle * 180) / Math.PI;
  return (
    <svg
      viewBox="-20 -20 40 40"
      aria-hidden
      focusable="false"
      className={cn("rl-glyph", className)}
    >
      <g transform={`rotate(${deg.toFixed(1)})`}>
        {[1, 2, 3].map((ring) => (
          <ellipse
            key={ring}
            rx={rx + ring * 3.4}
            ry={rz + ring * 3.4}
            className="rl-glyph-ring"
          />
        ))}
        <ellipse rx={rx} ry={rz} className="rl-glyph-stone" />
      </g>
    </svg>
  );
}
