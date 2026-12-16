"use client";

import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";
import { useMotionOn } from "@/components/semantic/use-root-data";

const importScene = () => import("./scene-root");

function Mount({ route }: { route: string }) {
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

/**
 * The host the shared mount hook lends the session canvas to. With motion
 * reduced the drawn rooms stay instead: a walk that cuts is no walk, and the
 * plates say the same thing standing still.
 */
export function SceneLoader({ route }: { route: string }) {
  const motion = useMotionOn();
  return motion ? <Mount route={route} /> : null;
}
