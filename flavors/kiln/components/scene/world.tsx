import * as React from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";

import { kick, settle } from "@/lib/scene/clock";
import { useSceneSlot } from "@/lib/scene/session";
import { sceneStore } from "@/lib/scene/store";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import { bindStudio } from "./bind-studio";
import type { Studio } from "./studio";
import { turn } from "./turn";

/**
 * The studio, drawn as view 0 over whichever stage is on the page. Its
 * subscriptions attach in one effect and detach in its cleanup, which also
 * frees the GPU (`bind-studio.ts`).
 */
export function World() {
  const slot = useSceneSlot();
  const scene = useThree((state) => state.scene);
  const studioRef = React.useRef<Studio | null>(null);

  // A slot inside a sideways scroller (the shelf) moves without the page
  // scrolling; a frame per scroll keeps the pot glued to it.
  React.useEffect(() => {
    const follow = (e: Event) => {
      if (e.target !== document) kick();
    };
    document.addEventListener("scroll", follow, {
      capture: true,
      passive: true,
    });
    return () =>
      document.removeEventListener("scroll", follow, { capture: true });
  }, []);

  React.useEffect(() => {
    const quality = sceneStore.getState().tier === 2 ? 2 : 1;
    const bound = bindStudio(scene, quality);
    studioRef.current = bound.studio;
    return () => {
      bound.detach();
      studioRef.current = null;
    };
  }, [scene]);

  useFrame((state, delta) => {
    const studio = studioRef.current;
    const el = slot?.current;
    if (!studio || !el || !(state.camera instanceof PerspectiveCamera)) return;
    const height = el.clientHeight;
    const aspect = height > 0 ? el.clientWidth / height : 0.8;
    settle(studio.frame(delta, state.camera, aspect, turn));
  });

  return <SceneMonitor />;
}
