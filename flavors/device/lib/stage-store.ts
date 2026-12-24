import { createStore } from "zustand/vanilla";

import type { ViewId } from "./scene/poses";

/**
 * What a page asks of the unit beyond its route's pose: a view (the project
 * page turns it to the part it is describing) and how far it is opened up
 * (About's teardown). Null keeps the route's own. A plain store, so the
 * page's controls set it without three.js and the scene follows when live.
 */
export type StageState = {
  view: ViewId | null;
  /** 0 closed to 1 fully opened, or null for the pose's own. */
  explode: number | null;
  /** Bumped to run the faders' motors to the stops and back to the program's levels. */
  sweeps: number;
};

export const stageStore = createStore<StageState>()(() => ({
  view: null,
  explode: null,
  sweeps: 0,
}));

/** A motor test: the faders run to their stops and back to the program's levels. */
export function sweepFaders() {
  stageStore.setState({ sweeps: stageStore.getState().sweeps + 1 });
}

export function setView(view: ViewId | null) {
  if (stageStore.getState().view !== view) stageStore.setState({ view });
}

export function setExplode(explode: number | null) {
  const value = explode === null ? null : Math.min(1, Math.max(0, explode));
  if (stageStore.getState().explode !== value) {
    stageStore.setState({ explode: value });
  }
}

/** Back to the route's own pose, when a page that steered the unit leaves. */
export function resetStage() {
  stageStore.setState({ view: null, explode: null });
}
