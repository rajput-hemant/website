"use client";

import * as React from "react";
import { resetDeck } from "@/flavors/runout/lib/deck";
import type { SceneRoute } from "@/flavors/runout/lib/stage";

import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";
import { useMotionOn } from "@/components/semantic/use-root-data";

const importScene = () => import("./scene-root");

/** The host the shared mount hook lends the session canvas to. */
function Live({ route }: { route: SceneRoute }) {
  const { rootRef, hostRef, live } = useSceneMount(route, importScene);
  React.useEffect(() => {
    resetDeck();
    return resetDeck;
  }, []);
  return (
    <div
      ref={rootRef}
      data-scene-root
      data-scene-live={live ? "" : undefined}
      className="absolute inset-0"
    >
      <div ref={hostRef} aria-hidden className="absolute inset-0 touch-pan-y" />
    </div>
  );
}

/**
 * The live stage, only with motion on: reduced motion keeps the drawn
 * still, which is the same composition. Turning motion off mid-visit
 * unmounts the host, and the poster comes back.
 */
export function SceneLoader({ route }: { route: SceneRoute }) {
  return useMotionOn() ? <Live route={route} /> : null;
}
