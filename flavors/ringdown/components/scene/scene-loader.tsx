"use client";

import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";
import { useMotionOn } from "@/components/semantic/use-root-data";

const importScene = () => import("./scene-root");

/**
 * The host the shared mount hook lends the session canvas to. The swing of
 * the pendulums and the pen drawing are motion, so with motion off (or
 * reduced) it never mounts and the engraving stays: the same instrument,
 * still, with the whole figure on the card. Turning motion off later
 * unmounts the host, which hands the slot back to the engraving.
 */
export function SceneLoader({ route }: { route: string }) {
  const motion = useMotionOn();
  return motion ? <LiveScene route={route} /> : null;
}

function LiveScene({ route }: { route: string }) {
  const { rootRef, hostRef, live } = useSceneMount(route, importScene);
  return (
    <div
      ref={rootRef}
      data-scene-root
      data-scene-live={live ? "" : undefined}
      className="absolute inset-0"
    >
      <div ref={hostRef} aria-hidden className="absolute inset-0" />
    </div>
  );
}
