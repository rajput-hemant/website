import { noteDrop } from "@/flavors/maquette/lib/scene/drop-input";

import { kick, motionOn } from "@/lib/scene/clock";
import { sceneInspect } from "@/lib/scene/inspect";
import {
  bindDragInput,
  createSessionScene,
  type DragBounds,
} from "@/lib/scene/session";

import { World } from "./world";

/** Turning and zooming the site model (`lib/scene/inspect.ts`), all the way round. */
const turn = sceneInspect({
  pitch: [-0.5, 0.5],
  zoom: [0.8, 1.8],
  reducedMotion: () => !motionOn(),
  onWake: () => kick(),
});

/** Hover only: the drag belongs to the inspect. */
const HOVER: DragBounds = { x: [0, 0], y: [0, 0] };

/**
 * A click (not the end of a drag) on the stage: the world ray-casts it on
 * its next frame, and on the 404 sets a foam block down where it lands.
 */
function bindDrop(host: HTMLElement) {
  let from = { x: 0, y: 0 };
  const down = (e: PointerEvent) => {
    from = { x: e.clientX, y: e.clientY };
  };
  const click = (e: MouseEvent) => {
    if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 6) return;
    if (noteDrop(host, e.clientX, e.clientY)) kick();
  };
  host.addEventListener("pointerdown", down);
  host.addEventListener("click", click);
  return () => {
    host.removeEventListener("pointerdown", down);
    host.removeEventListener("click", click);
  };
}

/** The lazy scene chunk: one site model for the whole session, lent to each slot. */
export const { mountScene, enableTilt } = createSessionScene({
  // The clock leaves the ticker at rest: no frame callbacks on an idle page.
  sleepWhenIdle: true,
  // Sharper on 2x and 3x phones, where the slot would otherwise sit at DPR 1;
  // the monitor drops it first (docs/guides/scene-dpr.md).
  narrowSlot: true,
  narrowDpr: 1.5,
  world: () => <World inspect={turn.frame} />,
  camera: { fov: 26, position: [0, 6, 10] },
  // The project page's section plane clips its piece.
  clipping: true,
  bindInput: (host) => {
    const offHover = bindDragInput(host, HOVER);
    const offTurn = turn.bindInput(host);
    const offDrop = bindDrop(host);
    return () => {
      offDrop();
      offTurn();
      offHover();
    };
  },
});
