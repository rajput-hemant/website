import * as React from "react";
import { useFrame } from "@react-three/fiber";

import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import { createBenchWorld } from "./bench-world";

/**
 * The bench, drawn in the stage's slot. Subscriptions attach on mount and
 * detach (freeing the GPU side) on cleanup, so a remount starts clean.
 */
export function World() {
  const [world] = React.useState(createBenchWorld);
  React.useEffect(() => {
    world.attach();
    return world.detach;
  }, [world]);
  useFrame((state, delta) => {
    world.frame(
      state.size.width * state.viewport.dpr,
      state.size.height * state.viewport.dpr,
      delta,
      state.gl,
      state.camera,
      state.size.width
    );
  });
  return (
    <>
      <primitive object={world.root} />
      <SceneMonitor />
    </>
  );
}
