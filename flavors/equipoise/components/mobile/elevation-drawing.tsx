import * as React from "react";
import type { Elevation } from "@/flavors/equipoise/lib/mobile/elevation";
import { cn } from "@/flavors/equipoise/lib/utils";

/**
 * The mobile drawn flat, as the scene's camera sees it at rest: shadows on
 * the wall, wires and bent arms, then the painted sheets. The poster before
 * WebGL, the whole picture without it, and what prints.
 */
export function ElevationDrawing({
  drawing,
  links,
  className,
}: {
  drawing: Elevation;
  /**
   * Where each element's sheet leads, by element: with it each sheet of
   * the drawing is a link, so the poster opens a project as the scene's
   * second tap does. Out of the tab order: the key and checklist beside
   * it are the keyboard's way in.
   */
  links?: readonly string[] | undefined;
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
      {drawing.sheets.map((sheet) => {
        const paint = <path className={`paint-${sheet.paint}`} d={sheet.d} />;
        const href = links?.[sheet.element];
        return href ? (
          <a
            key={sheet.element}
            href={href}
            tabIndex={-1}
            data-eq-sheet={sheet.element}
            className="eq-poster-sheet"
          >
            {paint}
          </a>
        ) : (
          <React.Fragment key={sheet.element}>{paint}</React.Fragment>
        );
      })}
    </svg>
  );
}
