import * as React from "react";

import { LazySceneLoader } from "./lazy-scene-loader";

export type SceneRoute = "home" | "projects" | "project" | "notfound";

/**
 * Where the galleries show on a page: the drawn plate first, then the loader,
 * which lends the session's one canvas to this box and fades the plate once a
 * frame is on screen. `plan` (`encodePlan`) tells the rooms which works hang
 * and which is in the light. The box is sized by its parent, so nothing
 * shifts when the canvas goes live.
 */
export function Stage({
  route,
  plan,
  poster,
}: {
  route: SceneRoute;
  plan: string;
  poster: React.ReactNode;
}) {
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={plan}
      className="absolute inset-0"
    >
      <div
        data-scene-poster
        aria-hidden
        className="absolute inset-0 overflow-hidden"
      >
        {poster}
      </div>
      <LazySceneLoader route={route} />
    </div>
  );
}
