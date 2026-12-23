"use client";

import * as React from "react";
import { bindPosterInput } from "@/flavors/device/components/unit/poster-input";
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

  // Until the scene is live, and after a slow device steps down to the
  // drawn unit, the poster takes the unit's presses itself.
  React.useEffect(() => {
    const host = hostRef.current;
    const poster = rootRef.current?.parentElement?.querySelector<HTMLElement>(
      ":scope > [data-scene-poster]"
    );
    if (live || !host || !poster) return;
    return bindPosterInput(host, poster);
  }, [live, hostRef, rootRef]);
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
