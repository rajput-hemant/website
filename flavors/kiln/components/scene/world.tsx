import * as React from "react";
import { onCut, onDip } from "@/flavors/kiln/lib/studio-bus";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";

import { kick, settle } from "@/lib/scene/clock";
import { useSceneSlot } from "@/lib/scene/session";
import { sceneStore } from "@/lib/scene/store";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import { bindStudio } from "./bind-studio";
import type { Studio } from "./studio";
import { onSpin, turn } from "./turn";

/**
 * How long the frame-rate sampler rests after the wire or a tile moves: the
 * cut eases in about 0.8 s and the dip runs down in DIP seconds. Those are
 * short bursts of frames between still gaps, which the sampler would read
 * as a slow device and drop the pot to its poster for the session.
 */
const QUIET_MS = 1600;

/**
 * True while the wire or a dip has moved within the last QUIET_MS, while a
 * hand turns the pot, and for QUIET_MS after it lets go: a hand's moves are
 * the same uneven bursts, and the coast after a fling is short.
 */
function useBenchQuiet() {
  const [quiet, setQuiet] = React.useState(false);
  React.useEffect(() => {
    let timer = 0;
    const hush = () => {
      setQuiet(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setQuiet(false), QUIET_MS);
    };
    const offCut = onCut(hush);
    const offDip = onDip(hush);
    const offSpin = onSpin((held) => {
      if (!held) {
        hush();
        return;
      }
      window.clearTimeout(timer);
      setQuiet(true);
    });
    return () => {
      offCut();
      offDip();
      offSpin();
      window.clearTimeout(timer);
    };
  }, []);
  return quiet;
}

/**
 * The studio, drawn as view 0 over whichever stage is on the page. Its
 * subscriptions attach in one effect and detach in its cleanup, which also
 * frees the GPU (`bind-studio.ts`).
 */
export function World() {
  const slot = useSceneSlot();
  const scene = useThree((state) => state.scene);
  const studioRef = React.useRef<Studio | null>(null);
  const quiet = useBenchQuiet();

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

  // Unpausing remounts the sampler, so it starts clean after the burst.
  return <SceneMonitor paused={quiet} />;
}
