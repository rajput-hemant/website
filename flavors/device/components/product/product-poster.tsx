import { UnitPoster } from "@/flavors/device/components/unit/unit-poster";
import { drawUnderside } from "@/flavors/device/lib/scene/drawing";
import type { PosterView } from "@/flavors/device/lib/scene/poster-views";
import { posterPoses } from "@/flavors/device/lib/scene/poster-views";

type Pt = { x: number; y: number };
const points = (pts: readonly Pt[]) =>
  pts.map((p) => `${p.x},${p.y}`).join(" ");

/**
 * The unit turned over, drawn: the shell's bottom with its rating label and
 * signal mark, standing on four feet, captioned as the view from below.
 */
function UndersidePoster() {
  const d = drawUnderside(posterPoses.underside);
  return (
    <svg
      viewBox={`0 0 ${d.width} ${d.height}`}
      aria-hidden
      focusable="false"
      data-poster-view="underside"
      className="poster block h-full w-full"
    >
      {d.shapes.map((shape) => (
        <g key={shape.id}>
          <polygon
            points={points(shape.hull)}
            className={`f-${shape.finish}`}
          />
          <polygon
            points={points(shape.hull)}
            className="shade edge"
            fillOpacity={0.22}
          />
          <polygon
            points={points(shape.face)}
            className={`f-${shape.finish} edge`}
          />
        </g>
      ))}
    </svg>
  );
}

/**
 * The product page's drawn unit, for when the 3D unit is not live: the
 * front view, the unit half opened for the logic board, and the unit turned
 * over for its rating plate. The leader shows the one its feature needs
 * (`data-view` on the poster) and runs to the part as that drawing places
 * it, so no leader ends on the top of a unit for a part underneath it.
 */
export function ProductPoster() {
  const views: readonly PosterView[] = ["front", "board"];
  return (
    <>
      {views.map((view) => (
        <UnitPoster key={view} pose={posterPoses[view]} view={view} />
      ))}
      <UndersidePoster />
    </>
  );
}
