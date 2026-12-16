"use client";

import type { SceneRoute } from "@/flavors/device/lib/scene/poses";
import { cn } from "@/flavors/device/lib/utils";

import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";

const importScene = () => import("./scene-root");

/**
 * The host the shared mount hook lends the session canvas to. The canvas is
 * decorative: every control on it has a twin in the control panel beside it.
 */
export function SceneLoader({ route }: { route: SceneRoute }) {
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
        className={cn("absolute inset-0", live && "touch-pan-y")}
      />
    </div>
  );
}
