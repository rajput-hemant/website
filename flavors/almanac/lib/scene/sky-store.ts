import { createStore } from "zustand/vanilla";

import { generateSky, type Sky, type SkyProject } from "../sky";

/**
 * What the page tells the sky, outside React and three.js: the generated
 * sky (published by the plate) and the figure the visitor chose in the
 * finder. The live scene subscribes on mount and unsubscribes on cleanup.
 */
/** The chart's overlays, as an atlas prints them on and off. */
export type Overlays = {
  /** The figures' lines. */
  lines: boolean;
  /** Each figure's boundary box. */
  bounds: boolean;
  /** Hour circles, parallels, the equator and the ecliptic. */
  grid: boolean;
  /** The chosen figure's stars, each marked with its magnitude. */
  mags: boolean;
};

export type OverlayKey = keyof Overlays;

export const OVERLAY_KEYS: readonly OverlayKey[] = [
  "lines",
  "bounds",
  "grid",
  "mags",
];

export const DEFAULT_OVERLAYS: Overlays = {
  lines: true,
  bounds: false,
  grid: true,
  mags: false,
};

/** How far the reader has turned the view from the aim, in degrees. */
export type Look = { ra: number; dec: number };

/** The overlays as a token list, for the slot's `data-overlays`. */
export const overlayTokens = (overlays: Overlays) =>
  OVERLAY_KEYS.filter((key) => overlays[key]).join(" ");

export type SkyState = {
  sky: Sky | null;
  /** The catalogue the sky was generated from, as a stable key. */
  key: string;
  /** The finder's choice, or null for the page's own figure (the board). */
  chosen: string | null;
  overlays: Overlays;
  look: Look;
  /** A live sky is on screen (not the poster), so the view can be turned. */
  live: boolean;
};

export const skyStore = createStore<SkyState>()(() => ({
  sky: null,
  key: "",
  chosen: null,
  overlays: DEFAULT_OVERLAYS,
  look: { ra: 0, dec: 0 },
  live: false,
}));

/** The most the view turns from its aim, degrees east or west and up or down. */
export const LOOK_LIMIT = { ra: 40, dec: 28 };

const clamp = (v: number, limit: number) =>
  Math.round(Math.min(limit, Math.max(-limit, v)) * 100) / 100;

export function setOverlay(key: OverlayKey, on: boolean) {
  const { overlays } = skyStore.getState();
  if (overlays[key] !== on) {
    skyStore.setState({ overlays: { ...overlays, [key]: on } });
  }
}

export function setLook(ra: number, dec: number) {
  const next = {
    ra: clamp(ra, LOOK_LIMIT.ra),
    dec: clamp(dec, LOOK_LIMIT.dec),
  };
  const { look } = skyStore.getState();
  if (look.ra !== next.ra || look.dec !== next.dec) {
    skyStore.setState({ look: next });
  }
}

export const setLive = (live: boolean) => {
  if (skyStore.getState().live !== live) skyStore.setState({ live });
};

/** A new plate starts from the atlas's defaults, looking straight at its aim. */
export function resetView() {
  skyStore.setState({ overlays: DEFAULT_OVERLAYS, look: { ra: 0, dec: 0 } });
}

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
