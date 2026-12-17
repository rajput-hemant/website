import type { Elevation } from "@/flavors/equipoise/lib/mobile/elevation";
import { cn } from "@/flavors/equipoise/lib/utils";

/**
 * The mobile drawn flat, as the scene's camera sees it at rest: shadows on
 * the wall, wires and bent arms, then the painted sheets. The poster before
 * WebGL, the whole picture without it, and what prints.
 */
export function ElevationDrawing({
  drawing,
  className,
}: {
  drawing: Elevation;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox={`0 0 ${drawing.width} ${drawing.height}`}
      preserveAspectRatio="xMidYMid meet"
      className={cn("block size-full", className)}
    >
      <path className="shadow" d={drawing.shadow} />
      {drawing.rods.map((rod, i) => (
        <polyline
          key={i}
          className="rod"
          points={rod.points}
          strokeWidth={rod.kind === "arm" ? 2.2 : 1.1}
        />
      ))}
      {drawing.sheets.map((sheet) => (
        <path
          key={sheet.element}
          className={`paint-${sheet.paint}`}
          d={sheet.d}
        />
      ))}
    </svg>
  );
}
