"use client";

import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";
import { useMotionOn } from "@/components/semantic/use-root-data";

const importScene = () => import("./scene-root");

/**
 * The host the shared mount hook lends the session canvas to. A tube
 * striking and a lamp moving over the bench are motion, so with motion off
 * (or reduced) it never mounts and the drawn sign stays: the same glass
 * from the same model, lit or cold, still. Turning motion off later
 * unmounts the host, which hands the slot back to the drawing.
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
