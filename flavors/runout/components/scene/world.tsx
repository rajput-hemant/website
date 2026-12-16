import * as React from "react";
import { deckStore, setPlaying } from "@/flavors/runout/lib/deck";
import { surface, voices } from "@/flavors/runout/lib/sound/voices";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera, type Group } from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { sceneStore } from "@/lib/scene/store";
import { isSoundOn, playVoice, startLoop, type LoopHandle } from "@/lib/sound";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import { releaseAll, setPressSize } from "./press";
import { createRig, type Rig, type Sounds } from "./rig";

/** Scene sounds only after a gesture, with sound on, in a visible tab. */
const mayPlay = () =>
  isSoundOn() &&
  !document.hidden &&
  "userActivation" in navigator &&
  navigator.userActivation.hasBeenActive;

function createSounds(): Sounds {
  let loop: LoopHandle | null = null;
  return {
    slide: () => {
      if (mayPlay()) playVoice(voices.sleeve);
    },
    needle: () => {
      if (mayPlay()) playVoice(voices.needle);
    },
    surface: (on) => {
      if (on && !loop && mayPlay()) loop = startLoop(surface);
      if (!on && loop) {
        loop.stop(0.4);
        loop = null;
      }
    },
  };
}

/**
 * Builds the rig into `group` and attaches everything it listens to: the
 * theme, the scene store (tier and hover) and the deck. The returned
 * cleanup detaches all of it and frees the GPU resources, so a StrictMode
 * remount builds a fresh rig with nothing left behind.
 */
export function mountWorld(
  group: Group,
  onRig: (rig: Rig | null) => void
): () => void {
  const sounds = createSounds();
  const rig = createRig({
    motion: motionOn,
    sounds,
    onRedraw: () => kick(),
  });
  group.add(rig.root);
  onRig(rig);
  setPressSize(sceneStore.getState().tier);

  const paint = () => {
    rig.paint(
      tokenColor("--color-accent", "#0e6b58"),
      tokenColor("--color-light", "#d9d6cf")
    );
    kick();
  };
  paint();
  const offTheme = watchTheme(paint);
  const offScene = sceneStore.subscribe((s, prev) => {
    if (s.tier !== prev.tier) {
      // Lost context or a step down: free the textures; a live tier presses again at its size.
      if (s.tier === 0) releaseAll();
      else if (setPressSize(s.tier)) rig.repress();
    }
    if (s.hovered !== prev.hovered || s.board !== prev.board) kick(2);
  });
  const offDeck = deckStore.subscribe(() => kick(2));
  // Sound turned off, or the tab hidden: the surface noise stops with it.
  // Sound turned back on while the record plays: it comes back.
  const hush = () => {
    if (document.hidden) setPlaying(false);
    sounds.surface(
      deckStore.getState().playing && isSoundOn() && !document.hidden
    );
  };
  const soundObserver = new MutationObserver(hush);
  soundObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-sound"],
  });
  document.addEventListener("visibilitychange", hush);
  kick(2);

  return () => {
    offTheme();
    offScene();
    offDeck();
    soundObserver.disconnect();
    document.removeEventListener("visibilitychange", hush);
    group.remove(rig.root);
    rig.dispose();
    releaseAll();
    onRig(null);
    settle(false);
  };
}

/** The stage in view 0 of the session's viewport canvas. */
export function World() {
  const groupRef = React.useRef<Group>(null);
  const rigRef = React.useRef<Rig | null>(null);

  React.useLayoutEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    return mountWorld(group, (rig) => {
      rigRef.current = rig;
    });
  }, []);

  useFrame((state, delta) => {
    const rig = rigRef.current;
    if (!rig || !(state.camera instanceof PerspectiveCamera)) return;
    settle(rig.frame(delta, state.camera));
  });

  return (
    <>
      <group ref={groupRef} />
      <SceneMonitor />
    </>
  );
}
