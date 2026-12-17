import * as React from "react";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "three";

import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import { createMobileWorld } from "./mobile-world";

/**
 * The mobile, drawn in the slot's view. Subscriptions attach on mount and
 * detach (freeing the GPU side) on cleanup, so a remount starts clean.
 */
export function World() {
  const [world] = React.useState(createMobileWorld);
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
      <SceneMonitor />
    </>
  );
}
