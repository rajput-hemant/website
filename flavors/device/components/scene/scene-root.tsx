import {
  bindDragInput,
  createSessionScene,
  type DragBounds,
} from "@/lib/scene/session";

import { bindUnitInput } from "./unit-input";
import { World } from "./world";

/** Hover only: the drag belongs to the dial. */
const HOVER: DragBounds = { x: [0, 0], y: [0, 0] };

/**
 * The lazy scene chunk: one unit for the whole session, drawn as view 0 of
 * the fixed viewport canvas over whichever slot is on the page. z-10 keeps
 * it over the page ground and below the header and overlays.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: { fov: 22, position: [-3.6, 5.2, 5.8] },
  // MSAA on phones too: without it the display's 672 dots shimmer into a
  // moire at DPR 1, and the scene sleeps whenever nothing moves.
  antialias: "always",
  // An idle page runs no frame callback at all.
  sleepWhenIdle: true,
  viewport: { zIndex: 10, transitionName: "unit-canvas" },
  bindInput: (host) => {
    const offHover = bindDragInput(host, HOVER);
    const offUnit = bindUnitInput(host);
    return () => {
      offUnit();
      offHover();
    };
  },
});
