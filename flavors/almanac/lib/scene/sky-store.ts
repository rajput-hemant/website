import { createStore } from "zustand/vanilla";

import { generateSky, type Sky, type SkyProject } from "../sky";

/**
 * What the page tells the sky, outside React and three.js: the generated
 * sky (published by the plate) and the figure the visitor chose in the
 * finder. The live scene subscribes on mount and unsubscribes on cleanup.
 */
export type SkyState = {
  sky: Sky | null;
  /** The catalogue the sky was generated from, as a stable key. */
  key: string;
  /** The finder's choice, or null for the page's own figure (the board). */
  chosen: string | null;
};

export const skyStore = createStore<SkyState>()(() => ({
  sky: null,
  key: "",
  chosen: null,
}));

/** A stable key for a catalogue: the fields the generator reads. */
export const catalogueKey = (projects: readonly SkyProject[]) =>
  JSON.stringify(
    projects.map((p) => [p.slug, p.name, p.status, p.year, p.stack])
  );

/** Publishes the catalogue; regenerates only when it actually changed. */
export function publishSky(projects: readonly SkyProject[]): Sky {
  const key = catalogueKey(projects);
  const state = skyStore.getState();
  if (state.sky && state.key === key) return state.sky;
  const sky = generateSky(projects);
  skyStore.setState({ sky, key });
  return sky;
}

export const choose = (chosen: string | null) => {
  if (skyStore.getState().chosen !== chosen) skyStore.setState({ chosen });
};
