"use client";

import type { SceneRoute } from "@/flavors/press/lib/scene/poses";
import { cn } from "@/flavors/press/lib/utils";

import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";

const importScene = () => import("./scene-root");

/**
 * The host the shared mount hook lends the session canvas to, plus tilt on
 * touch screens. `bare` is an inner sheet's host: the press is not drawn
 * there (`pressShown` in `lib/scene/poses.ts`), so it takes no pointer and
 * offers no peel or tilt; it only lends the canvas to the page's own views.
 */
export function SceneLoader({
  route,
  bare = false,
}: {
  route: SceneRoute;
  bare?: boolean;
}) {
  const { rootRef, hostRef, live, canTilt, enableTilt } = useSceneMount(
    route,
    importScene
  );
  const peel = live && !bare;
  return (
    <div
      ref={rootRef}
      data-scene-root
      data-scene-live={live ? "" : undefined}
      className={cn("absolute inset-0", bare && "pointer-events-none")}
    >
      <div
        ref={hostRef}
        aria-hidden
        data-cursor={peel ? "Peel" : undefined}
        className={cn(
          "absolute inset-0",
          bare ? "pointer-events-none" : "touch-pan-y",
          peel && "cursor-grab active:cursor-grabbing"
        )}
      />
      {canTilt && !bare && (
        <button
          type="button"
          onClick={enableTilt}
          className="absolute right-0 bottom-0 z-20 min-h-11 bg-sheet px-3 slug text-ink! shadow-[inset_0_0_0_1px_var(--color-rule)]"
        >
          Tilt the press
        </button>
      )}
    </div>
  );
}
