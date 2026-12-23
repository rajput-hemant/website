import * as React from "react";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "three";

import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import { createGardenWorld } from "./garden-world";
import { isRaking, onRaking } from "./pointer";

/**
 * The garden, drawn in the plate's slot. Subscriptions attach on mount and
 * detach (freeing the GPU side) on cleanup, so a remount starts clean.
 */
export function World() {
  const [world] = React.useState(createGardenWorld);
  // A stroke is the gesture's cost, a short burst of map uploads: the
  // sampler is held through it and starts afresh once the gravel settles,
  // so a weak GPU is judged on the garden, not on the rake.
  const raking = React.useSyncExternalStore(onRaking, isRaking, () => false);
  React.useEffect(() => {
    world.attach();
    return world.detach;
  }, [world]);
  useFrame((state, delta) => {
    if (state.camera instanceof PerspectiveCamera) {
      world.frame(state.camera, state.size.width, state.size.height, delta);
    }
  });
  return (
    <>
      <primitive object={world.root} />
      <SceneMonitor paused={raking} />
    </>
  );
}
