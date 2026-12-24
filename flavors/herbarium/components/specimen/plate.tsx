import type { PlateDrawing } from "@/flavors/herbarium/lib/specimen/plate";
import { cn } from "@/flavors/herbarium/lib/utils";

/**
 * The static botanical plate: the generated plant projected flat, as SVG.
 * It is the poster under the live scene, the whole drawing when motion or
 * 3D is off or WebGL is missing, and what prints. Colours come from the
 * theme's tokens (`.plate` in styles.css), so it flips with the light.
 */
export function Plate({
  drawing,
  className,
}: {
  drawing: PlateDrawing;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox={drawing.viewBox}
      preserveAspectRatio="xMidYMid meet"
      className={cn("plate block size-full overflow-visible", className)}
    >
      <g>
        {drawing.lines
          .filter((line) => line.tone !== "vein" && line.tone !== "fine")
          .map((line) => (
            <path
              key={line.tone}
              d={line.d}
              data-tone={line.tone}
              className="line"
            />
          ))}
      </g>
      <g>
        {drawing.stemFill ? (
          <path d={drawing.stemFill} className="stem" data-fill="" />
        ) : (
          drawing.stems.map((stem) => (
            <path
              key={stem.width}
              d={stem.d}
              strokeWidth={stem.width}
              className="stem"
            />
          ))
        )}
      </g>
      <g>
        {drawing.blades.map((blade, i) => (
          <path
            key={i}
            d={blade.d}
            data-tone={blade.tone}
            data-leaf={blade.mid ? blade.leaf : undefined}
            data-mid={blade.mid}
            className="blade"
          />
        ))}
      </g>
      <g>
        {drawing.lines
          .filter((line) => line.tone === "vein" || line.tone === "fine")
          .map((line) => (
            <path
              key={line.tone}
              d={line.d}
              data-tone={line.tone}
              className="line"
            />
          ))}
      </g>
    </svg>
  );
}
