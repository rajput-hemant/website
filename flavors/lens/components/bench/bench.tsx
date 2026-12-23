import { kindAt } from "@/flavors/lens/lib/optics";
import { fitTitle } from "@/flavors/lens/lib/scene/aperture";
import { parseForm } from "@/flavors/lens/lib/scene/plate";
import {
  GLASS_SHARE,
  restPose,
  type SceneRoute,
} from "@/flavors/lens/lib/scene/pose";
import { cn, cssVars } from "@/flavors/lens/lib/utils";

import { clipPolygon, LensDrawing } from "./lens-drawing";
import { Plate, type PlateView } from "./plate";
import { PlateTitle } from "./plate-title";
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
  // Each plate's title is set to sit whole inside its glass on this bench.
  const fitted = (view: PlateView): PlateView => ({
    ...view,
    fit: fitTitle(view.title, parseForm(view.form), route),
  });
  const base = fitted(plate);
  const stretch = base.fit?.stretch ?? 1;
  const form = parseForm(plate.form);
  // Drawn where the live glass rests, so the handover does not jump.
  const pose = restPose(route, form.twist);
  const glass = GLASS_SHARE * 100;
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={plate.id}
      className={cn("bench", className)}
    >
      <Plate base={base} {...(plates ? { plates: plates.map(fitted) } : {})} />
      <div
        data-scene-poster
        aria-hidden
        style={cssVars({ "--stretch": String(stretch) })}
        className="absolute inset-0 transition-opacity duration-(--duration-ui)"
      >
        <div
          className="loupe"
          style={{
            clipPath: clipPolygon(form, pose, stretch),
            ...cssVars({
              "--glass-w": `${glass * stretch}cqmin`,
              "--glass-h": `${glass}cqmin`,
            }),
          }}
        >
          <div className="loupe-copy">
            <span className="plate-axis" />
            <PlateTitle view={base} />
          </div>
        </div>
        <span className="poster-caustic" />
        <LensDrawing
          form={form}
          pose={pose}
          stretch={stretch}
          kind={kindAt(plate.kind)}
          style={cssVars({
            "--glass-w": `${glass * stretch * 1.02}cqmin`,
            "--glass-h": `${glass * 1.02}cqmin`,
          })}
          className="absolute top-1/2 left-1/2 h-(--glass-h) w-(--glass-w) -translate-1/2 overflow-visible"
        />
      </div>
      <SceneGate route={route} />
    </div>
  );
}
