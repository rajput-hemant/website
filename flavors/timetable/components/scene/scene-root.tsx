import { createSessionScene } from "@/lib/scene/session";

import { bindInput } from "./input";
import { views } from "./views";
import { World } from "./world";

/**
 * The lazy scene chunk: one indicator for the whole session, drawn as view 0
 * of the fixed viewport canvas over whichever slot is on the page, plus the
 * page's own objects (`views/`) in their placeholders. z-10 keeps
 * it over the page and under the dock and tilt button (z-20),
 * the sign band (z-30) and overlays.
 */
export const { mountScene, enableTilt } = createSessionScene({
  // The clock leaves the ticker at rest: no frame callbacks on an idle page.
  sleepWhenIdle: true,
  world: () => <World />,
  camera: { fov: 26, position: [0, 0, 12] },
  bindInput,
  // The lettering is the point of the sign, and the scene is a dozen draw
  // calls with no post: render at the screen's density (up to 2) and keep
  // MSAA on phones too. The monitor's step-down drops both first
  // (docs/guides/scene-dpr.md).
  dpr: { 1: [1, 1.5], 2: [1, 2] },
  narrowDpr: 2,
  antialias: "always",
  viewport: { zIndex: 10, views },
});
