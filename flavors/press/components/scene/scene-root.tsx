import { createSessionScene } from "@/lib/scene/session";

import { pressViews } from "./views";
import { World } from "./world";

/**
 * The lazy scene chunk: one press for the whole session, drawn as view 0 of
 * the fixed viewport canvas over whichever slot is on the page. z-10 keeps
 * it over the stock and below the header (z-20), frame (z-40) and overlays.
 * The page's other press objects are views of the same canvas.
 */
export const { mountScene, enableTilt } = createSessionScene({
  // The clock leaves the ticker at rest: no frame callbacks on an idle page.
  sleepWhenIdle: true,
  world: () => <World />,
  camera: { fov: 30, position: [2.4, 3.1, 6.2] },
  drag: { x: [-260, 260], y: [-160, 160] },
  clipping: true,
  // Sharper on 2x and 3x phones; the monitor drops it first (docs/guides/scene-dpr.md).
  narrowDpr: 1.5,
  viewport: { zIndex: 10, views: pressViews },
});
