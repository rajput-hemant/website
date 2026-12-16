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
  antialias: "wide",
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
