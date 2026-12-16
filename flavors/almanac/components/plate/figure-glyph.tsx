import { figureGlyph } from "@/flavors/almanac/lib/plate";
import type { Constellation } from "@/flavors/almanac/lib/sky";
import { cn } from "@/flavors/almanac/lib/utils";

/** One figure on its own, fitted to a square: catalogue cards and tables. */
export function FigureGlyph({
  figure,
  className,
}: {
  figure: Constellation;
  className?: string;
}) {
  const size = 120;
  const { stars, lines } = figureGlyph(figure, size);
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden
      focusable="false"
      className={cn("glyph block", className)}
    >
      {lines.map((l, i) => (
        <line
          key={i}
          className="glyph-line"
          x1={l.x1.toFixed(1)}
          y1={l.y1.toFixed(1)}
          x2={l.x2.toFixed(1)}
          y2={l.y2.toFixed(1)}
        />
      ))}
      {stars.map((s, i) => (
        <circle
          key={i}
          className="glyph-star"
          data-alpha={i === 0 ? "" : undefined}
          cx={s.x.toFixed(1)}
          cy={s.y.toFixed(1)}
          r={Math.max(1.1, s.r * 1.6).toFixed(1)}
        />
      ))}
    </svg>
  );
}
