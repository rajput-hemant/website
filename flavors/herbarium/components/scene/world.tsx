import * as React from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";

import { settle } from "@/lib/scene/clock";
import { useSceneSlot } from "@/lib/scene/session";
import { input } from "@/lib/scene/store";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import { bindGarden } from "./bind-garden";
import type { Pointer } from "./garden";

/** Written each frame from the shared input, never reallocated. */
const pointer: Pointer = { x: 0, y: 0, inside: false };

/**
 * The specimen under glass, drawn as view 0 over whichever sheet is on the
 * page. Its subscriptions attach in one effect and detach in its cleanup,
 * which also frees the GPU (`bind-garden.ts`).
 */
export function World() {
  const slot = useSceneSlot();
  const scene = useThree((state) => state.scene);
  const boundRef = React.useRef<ReturnType<typeof bindGarden> | null>(null);

  React.useEffect(() => {
    const bound = bindGarden(scene, slot);
    boundRef.current = bound;
    return () => {
      bound.detach();
      boundRef.current = null;
    };
  }, [scene, slot]);

  useFrame((state, delta) => {
    const bound = boundRef.current;
    const el = slot?.current;
    if (!bound || !el || !(state.camera instanceof PerspectiveCamera)) return;
    pointer.x = input.px;
    pointer.y = input.py;
    // Touch has no hover: a swipe across the sheet still sways it for a moment.
    pointer.inside = input.inside || performance.now() - input.movedAt < 240;
    const height = el.clientHeight;
    const aspect = height > 0 ? el.clientWidth / height : 1;
    settle(bound.frame(delta, pointer, state.camera, aspect));
  });

  return <SceneMonitor />;
}
