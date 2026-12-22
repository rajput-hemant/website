import { poseFor } from "@/flavors/calibre/lib/scene/poses";
import { onLoupeMoved } from "@/flavors/calibre/lib/scene/touch-loupe";

import { kick, motionOn } from "@/lib/scene/clock";
import { sceneInspect } from "@/lib/scene/inspect";
import {
  bindDragInput,
  createSessionScene,
  type DragBounds,
} from "@/lib/scene/session";
import { sceneStore } from "@/lib/scene/store";

import { World } from "./world";

/**
 * Turning and zooming the movement (`lib/scene/inspect.ts`): pitch stops a
 * little past edge on, so the plate never flips over the bezel's prints.
 */
const turn = sceneInspect({
  pitch: [-1.3, 1.3],
  zoom: [0.8, 1.8],
  reducedMotion: () => !motionOn(),
  onWake: () => kick(),
});

/** Hover only: the drag belongs to the inspect. */
const HOVER: DragBounds = { x: [0, 0], y: [0, 0] };

/** The lazy scene chunk: one movement for the whole session, lent to each slot. */
export const { mountScene, enableTilt } = createSessionScene({
  // The clock leaves the ticker at rest: no frame callbacks on an idle page.
  sleepWhenIdle: true,
  // Sharper on 2x and 3x phones, where the slot would otherwise sit at DPR 1;
  // the monitor drops it first (docs/guides/scene-dpr.md).
  narrowSlot: true,
  narrowDpr: 1.5,
  world: () => <World inspect={turn.frame} />,
  camera: { fov: 30, position: [0, 0, 4.2] },
  bindInput: (host) => {
    const offHover = bindDragInput(host, HOVER);
    const offTurn = turn.bindInput(host);
    // The loupe follows a mouse: a frame per move, and one to put it away.
    const loupe = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (poseFor(sceneStore.getState().route).loupe) kick();
    };
    host.addEventListener("pointermove", loupe, { passive: true });
    host.addEventListener("pointerleave", loupe);
    // A finger's loupe is moved by the ring, which asks for a frame here,
    // so the clock stays in this lazy chunk.
    const offHeld = onLoupeMoved(kick);
    return () => {
      offHeld();
      host.removeEventListener("pointermove", loupe);
      host.removeEventListener("pointerleave", loupe);
      offTurn();
      offHover();
    };
  },
});
