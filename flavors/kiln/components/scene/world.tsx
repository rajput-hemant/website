import * as React from "react";
import { onCut, onDip } from "@/flavors/kiln/lib/studio-bus";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";

import { kick, settle } from "@/lib/scene/clock";
import { useSceneSlot } from "@/lib/scene/session";
import { sceneStore } from "@/lib/scene/store";

import { bindStudio } from "./bind-studio";
import { KilnMonitor } from "./kiln-monitor";
import type { Studio } from "./studio";
import { onSpin, turn } from "./turn";

/**
 * How long the frame-rate sampler rests after the wire or a tile moves: the
 * cut eases in about 0.8 s and the dip runs down in DIP seconds. Those are
 * short bursts of frames between still gaps, which the sampler would read
 * as a slow device. The throw is not rested: it is the one long, even run
 * of frames, so it is what the sampler measures (`kiln-monitor.tsx`).
 */
const QUIET_MS = 1600;

/**
 * True while the wire or a dip has moved within the last QUIET_MS, while a
 * hand or a key turns the pot, and for QUIET_MS after it lets go: a hand's
 * moves are the same uneven bursts, and the coast after a fling is short.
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
 * Whether the stage shows a row of pixels. The shared session runs frames
 * for a stage within 100 px of the viewport, so it is measured before it
 * scrolls in, but draws nothing there; the throw waits while the stage is
 * off screen, as it does further away, instead of playing out unseen. An
 * observer, not a rect read per frame; a change asks for a frame.
 */
function useStageShown() {
  const shown = React.useRef(true);
  const watched = React.useRef<Element | null>(null);
  const observer = React.useRef<IntersectionObserver | null>(null);
  React.useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      const entry = entries.at(-1);
      if (!entry || entry.isIntersecting === shown.current) return;
      shown.current = entry.isIntersecting;
      kick();
    });
    observer.current = io;
    return () => {
      io.disconnect();
      observer.current = null;
      watched.current = null;
    };
  }, []);
  return (el: Element) => {
    const io = observer.current;
    if (io && el !== watched.current) {
      io.disconnect();
      io.observe(el);
      watched.current = el;
      shown.current = true;
    }
    return shown.current;
  };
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
  const stageShown = useStageShown();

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
    if (!stageShown(el)) {
      settle(false);
      return;
    }
    const height = el.clientHeight;
    const aspect = height > 0 ? el.clientWidth / height : 0.8;
    settle(studio.frame(delta, state.camera, aspect, turn));
  });

  return <KilnMonitor paused={quiet} />;
}
