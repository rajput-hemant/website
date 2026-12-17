import * as React from "react";
import { useFrame } from "@react-three/fiber";

import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import { createBathWorld } from "./bath-world";

/**
 * The bath, drawn in the stage's slot. Subscriptions attach on mount and
 * detach (freeing the GPU side) on cleanup, so a remount starts clean.
 */
export function World() {
  const [world] = React.useState(createBathWorld);
  React.useEffect(() => {
    world.attach();
    return world.detach;
  }, [world]);
  useFrame((state, delta) => {
    world.frame(
      state.size.width * state.viewport.dpr,
      state.size.height * state.viewport.dpr,
      delta,
      state.gl
    );
  });
  return (
    <>
      <primitive object={world.root} />
      <SceneMonitor />
    </>
  );
}
