import { parseForm, titleFit } from "@/flavors/lens/lib/scene/plate";
import { restPose, type SceneRoute } from "@/flavors/lens/lib/scene/pose";
import { cn, cssVars } from "@/flavors/lens/lib/utils";

import { clipPolygon, LensDrawing } from "./lens-drawing";
import { Plate, type PlateView } from "./plate";
import { SceneGate } from "./scene-gate";

export type { PlateView };

/**
 * The optical bench: a plate of type, and one piece of glass floating in
 * front of it. Server rendered, the glass is drawn: an outline over a loupe
 * that magnifies the plate's title with a fringe of colour. Once the scene
 * is live the real glass takes over the same spot and refracts the same
 * plate. `plates` are the page's projects: pointing at one swaps its plate
 * in and re-forms the glass. The box is sized by the caller and never by
 * its content, so the handover shifts nothing.
 */
export function Bench({
  route,
  plate,
  plates,
  className,
}: {
  route: SceneRoute;
  plate: PlateView;
  plates?: readonly PlateView[];
  className?: string;
}) {
  const form = parseForm(plate.form);
  // Drawn where the live glass rests, so the handover does not jump.
  const pose = restPose(route, form.twist);
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={plate.id}
      className={cn("bench", className)}
    >
      <Plate base={plate} {...(plates ? { plates } : {})} />
      <div
        data-scene-poster
        aria-hidden
        className="absolute inset-0 transition-opacity duration-(--duration-ui)"
      >
        <div className="loupe" style={{ clipPath: clipPolygon(form, pose) }}>
          <div className="loupe-copy">
            <span className="plate-axis" />
            <span
              style={cssVars({ "--fit": String(titleFit(plate.title)) })}
              className="plate-title"
            >
              {plate.title}
            </span>
          </div>
        </div>
        <span className="poster-caustic" />
        <LensDrawing
          form={form}
          pose={pose}
          className="absolute top-1/2 left-1/2 size-[59.16cqmin] -translate-1/2 overflow-visible"
        />
      </div>
      <SceneGate route={route} />
    </div>
  );
}
