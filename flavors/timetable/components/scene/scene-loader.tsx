"use client";

import type { SceneRoute } from "@/flavors/timetable/lib/scene/poses";
import { cn } from "@/flavors/timetable/lib/utils";
import { Smartphone } from "lucide-react";

import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";

const importScene = () => import("./scene-root");

/**
 * Renders inside the scene slot, next to its `[data-scene-poster]`: the host
 * the shared mount hook lends the session canvas to, plus the tilt button on
 * touch screens. `bare` is a canopy without the indicator
 * (`indicatorShown`): the host takes no pointer and offers no swing or
 * tilt; it only lends the canvas to the page's own views.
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
  const swing = live && !bare;

  return (
    <div
      ref={rootRef}
      data-scene-root
      className={cn("absolute inset-0", bare && "pointer-events-none")}
    >
      <div
        ref={hostRef}
        aria-hidden
        data-cursor={swing ? "Swing" : undefined}
        className={cn(
          "absolute inset-0",
          bare ? "pointer-events-none" : "touch-pan-y",
          swing && "cursor-grab active:cursor-grabbing"
        )}
      />
      {canTilt && !bare && (
        // A small plate clipped to the rail, clear of the board's face.
        <button
          type="button"
          onClick={enableTilt}
          aria-label="Tilt to swing"
          title="Tilt to swing"
          className="group absolute top-0 right-0 z-20 grid size-11 place-items-center"
        >
          <span
            aria-hidden
            className="grid size-7 place-items-center rounded-[4px] bg-sign text-signal shadow-[0_0_0_1.5px_var(--color-ground)]"
          >
            <Smartphone strokeWidth={2.25} className="size-3.5 -rotate-12" />
          </span>
        </button>
      )}
    </div>
  );
}
