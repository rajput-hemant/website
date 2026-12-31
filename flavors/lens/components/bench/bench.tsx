import { fitAddresses, fitTitle } from "@/flavors/lens/lib/scene/aperture";
import { parseForm } from "@/flavors/lens/lib/scene/plate";
import type { SceneRoute } from "@/flavors/lens/lib/scene/pose";
import { cn } from "@/flavors/lens/lib/utils";

import { BenchPoster } from "./bench-poster";
import { GlassGrip } from "./glass-grip";
import { Plate, type PlateView } from "./plate";
import { PosterView } from "./poster-view";
import { SceneGate } from "./scene-gate";

export type { PlateView };

/**
 * The optical bench: a plate of type, and one piece of glass floating in
 * front of it. Server rendered, the glass is drawn: an outline over a loupe
 * that magnifies the plate's title with a fringe of colour. Once the scene
 * is live the real glass takes over the same spot and refracts the same
 * plate. `plates` are the page's projects: pointing at one swaps its plate
 * in and re-forms the glass, live or drawn. The box is sized by the caller
 * and never by its content, so the handover shifts nothing.
 */
export function Bench({
  route,
  plate,
  plates,
  className,
  deferWarp = false,
}: {
  route: SceneRoute;
  plate: PlateView;
  plates?: readonly PlateView[];
  className?: string;
  /**
   * Serve the drawn glass's warp without its profile, drawn on hydration:
   * for the 404, whose bench every page carries in its data.
   */
  deferWarp?: boolean;
}) {
  // Each plate's title is set to sit whole inside its glass on this bench.
  // and its addresses inside the same glass, clear of the title.
  const fitted = (view: PlateView): PlateView => {
    const form = parseForm(view.form);
    const fit = fitTitle(view.title, form, route);
    return {
      ...view,
      fit,
      engraved: fitAddresses(view.addresses ?? [], fit, form, route),
    };
  };
  const base = fitted(plate);
  const shown = plates?.map(fitted);
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={plate.id}
      className={cn("bench", className)}
    >
      <Plate base={base} {...(shown ? { plates: shown } : {})} />
      <BenchPoster
        route={route}
        base={base}
        {...(shown ? { plates: shown } : {})}
      >
        <PosterView route={route} view={base} deferWarp={deferWarp} />
      </BenchPoster>
      <SceneGate route={route} />
      <GlassGrip />
    </div>
  );
}
