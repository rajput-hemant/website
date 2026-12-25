"use client";

import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";

const importScene = () => import("./scene-root");

/**
 * The host the shared mount hook lends the session canvas to. A sideways
 * drag turns the pot, a mouse dragged down looks into it; `touch-pan-y`
 * leaves a finger's vertical swipes to the page.
 */
export function SceneLoader({ route }: { route: string }) {
  const { rootRef, hostRef, live } = useSceneMount(route, importScene);
  return (
    <div
      ref={rootRef}
      data-scene-root
      data-scene-live={live ? "" : undefined}
      className="absolute inset-0"
    >
      <div
        ref={hostRef}
        aria-hidden
        className={
          live
            ? "absolute inset-0 cursor-grab touch-pan-y data-tilting:cursor-grabbing data-turning:cursor-grabbing"
            : "absolute inset-0 touch-pan-y"
        }
      />
    </div>
  );
}
