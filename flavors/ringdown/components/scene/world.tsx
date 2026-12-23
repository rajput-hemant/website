import * as React from "react";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "three";

import { createHarmonographWorld } from "./harmonograph-world";
import { RingdownMonitor } from "./scene-monitor";

/**
 * The instrument, drawn in the stage's slot. Subscriptions attach on mount
 * and detach (freeing the GPU side) on cleanup, so a remount starts clean.
 */
export function World() {
  const [world] = React.useState(createHarmonographWorld);
  React.useEffect(() => {
    world.attach();
    return world.detach;
  }, [world]);
  useFrame((state, delta) => {
    if (state.camera instanceof PerspectiveCamera) {
      world.frame(
        state.camera,
        state.size.width,
        state.size.height,
        delta,
        state.viewport.dpr
      );
    }
  });
  return (
    <>
      <primitive object={world.root} />
      <RingdownMonitor held={world.pushing} />
    </>
  );
}
