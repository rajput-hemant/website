import * as React from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";

import { pauseScene, sceneStore } from "@/lib/scene/store";
import { detectTier } from "@/lib/scene/tier";

import { createHarmonographWorld } from "./harmonograph-world";
import { RingdownMonitor } from "./scene-monitor";

/** A lost context is given back to the live scene once a session. */
let restoredOnce = false;

/**
 * The instrument, drawn in the stage's slot. Subscriptions attach on mount
 * and detach (freeing the GPU side) on cleanup, so a remount starts clean.
 * A lost GL context hands the stage to its poster (the shared session
 * does that); when the browser gives the context back, the stage goes
 * live again, once: a hold on the scene and its release remount it.
 */
export function World() {
  const [world] = React.useState(createHarmonographWorld);
  const gl = useThree((s) => s.gl);
  React.useEffect(() => {
    world.attach();
    return world.detach;
  }, [world]);
  React.useEffect(() => {
    const canvas = gl.domElement;
    const restored = () => {
      if (restoredOnce) return;
      restoredOnce = true;
      const tier = detectTier();
      if (!tier) return;
      sceneStore.setState({ tier, maxTier: tier });
      pauseScene()();
    };
    canvas.addEventListener("webglcontextrestored", restored);
    return () => canvas.removeEventListener("webglcontextrestored", restored);
  }, [gl]);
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
