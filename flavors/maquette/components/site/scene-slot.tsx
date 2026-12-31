import type * as React from "react";
import { LazySceneLoader } from "@/flavors/maquette/components/scene/lazy-scene-loader";
import { poses, type SceneRoute } from "@/flavors/maquette/lib/scene/poses";
import { cn } from "@/flavors/maquette/lib/utils";

import { PinLayer } from "./pin-layer";
import {
  ScenePoster,
  type CutLabels,
  type Pin,
  type PosterFrame,
} from "./scene-poster";

export type { Pin, SceneRoute };

/**
 * Where the model stands on this page: the drawn poster plus the loader,
 * which lends the session's one canvas to this slot and fades the poster
 * once a frame is on screen. `board` is what stands on the plinth, encoded
 * by `encodeBoard`, so the poster and the scene show the same model.
 * `pins` are the pieces that carry a numbered pin and their name; the scene
 * moves the pins with the model, so they stay in HTML and never in the
 * canvas. A lifted piece's pin turns basswood. The drag hint and the
 * keyboard twin sit in the strip the camera fit keeps clear under the site.
 */
export function SceneSlot({
  id,
  route,
  board = null,
  pins = [],
  label,
  hint,
  caption = true,
  stageClassName,
  frames,
  openCut,
  cutLabels,
  overlay,
  className,
}: {
  /** The figure's id, for a pointer sweep scoped to the model (home). */
  id?: string;
  route: SceneRoute;
  board?: string | null;
  pins?: readonly Pin[];
  /** What stands on the plinth, on the label at its edge. */
  label?: string;
  /** The one hint under the model, in place of the shared words. */
  hint?: string;
  /** Off where the page sets its own caption under the model (home). */
  caption?: boolean;
  /** The stage's aspect ratio, when not 16 by 10; fixed per breakpoint so CLS stays 0. */
  stageClassName?: string;
  /** The same aspects as numbers, so the server's poster is drawn at each (see ScenePoster). */
  frames?: readonly PosterFrame[];
  /** Where the project page's section plane stands when it opens. */
  openCut?: number;
  /** The section's labels, which the poster draws on the cut face as the scene does. */
  cutLabels?: CutLabels;
  /** Labels the live scene places over the model (the section's years and tools); hidden on the poster. */
  overlay?: React.ReactNode;
  className?: string;
}) {
  return (
    <figure id={id} className={cn("group/fig relative m-0", className)}>
      <div
        data-scene-slot
        data-scene-route={route}
        data-scene-board={board ?? undefined}
        style={{ viewTransitionName: "scene" }}
        className={cn(
          "relative aspect-[16/10] w-full select-none",
          stageClassName
        )}
      >
        <div
          data-scene-poster
          aria-hidden
          className="absolute inset-0 transition-opacity duration-(--duration-ui)"
        >
          <ScenePoster
            route={route}
            board={board}
            pins={pins}
            frames={frames}
            {...(openCut !== undefined && { openCut })}
            cutLabels={cutLabels}
          />
        </div>
        <LazySceneLoader route={route} hint={hint} />
        <PinLayer
          pins={pins}
          className="hidden group-has-[[data-scene-live]]/fig:block"
        />
        {overlay ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 hidden overflow-hidden group-has-[[data-scene-live]]/fig:block"
          >
            {overlay}
          </div>
        ) : null}
      </div>
      <figcaption className={cn("pt-3 caps", !caption && "sr-only")}>
        On the plinth{" "}
        <b className="font-sans text-sm font-medium tracking-normal text-ink normal-case">
          {label ?? poses[route].caption}
        </b>
      </figcaption>
    </figure>
  );
}
