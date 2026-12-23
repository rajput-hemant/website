import {
  CanvasClaim,
  HeldSceneLoader,
} from "@/flavors/broadside/components/scene/held-scene-loader";
import { LazySceneLoader } from "@/flavors/broadside/components/scene/lazy-scene-loader";
import {
  encodePlates,
  litPlate,
  type Plate,
} from "@/flavors/broadside/lib/plates";
import type { CanvasHolder } from "@/flavors/broadside/lib/scene/canvas-holder";
import type { SceneRoute } from "@/flavors/broadside/lib/scene/poses";
import { cn } from "@/flavors/broadside/lib/utils";

import { ScenePoster, StackPoster } from "./scene-poster";

export type { SceneRoute };

/**
 * Where the sheet sits on a page: the drawn poster plus the loader, which
 * lends the session's one canvas to this slot and fades the poster once a
 * frame is on screen. `lit` names the plate the page rests on (a project's
 * slug, or `cover`); every plate rides along in `data-scene-plates`, so the
 * poster and the scene print the same page and a hovered row can swap it.
 * The slot's box is fixed by the caller, so CLS stays 0. Where a page has
 * two slots (Home), each names the `holder` it answers to and holds the
 * canvas only in its turn; only one of them carries the scene's view
 * transition name.
 */
export function SceneSlot({
  route,
  lit,
  plates,
  holder,
  className,
}: {
  route: SceneRoute;
  lit: string;
  plates: readonly Plate[];
  /** On a page with two slots: which turn at the canvas is this slot's. */
  holder?: CanvasHolder;
  className?: string;
}) {
  const plate = litPlate(plates, lit, null);
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={lit}
      data-scene-plates={encodePlates(plates)}
      style={holder === "cover" ? undefined : { viewTransitionName: "scene" }}
      className={cn("relative", className)}
    >
      <div
        data-scene-poster
        aria-hidden
        className="absolute inset-0 transition-opacity duration-(--duration-ui)"
      >
        {route === "about" || route === "cover" ? (
          <StackPoster plates={plates} />
        ) : plate ? (
          <ScenePoster plate={plate} route={route} />
        ) : null}
      </div>
      {holder === "cover" ? <CanvasClaim holder={holder} /> : null}
      {holder ? (
        <HeldSceneLoader route={route} holder={holder} />
      ) : (
        <LazySceneLoader route={route} />
      )}
    </div>
  );
}
