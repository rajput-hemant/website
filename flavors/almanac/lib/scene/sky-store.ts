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
  /** The field, as a multiple of the plate's own: wider shows more of the dome. */
  zoom: number;
  /** A live sky is on screen (not the poster), so the view can be turned. */
  live: boolean;
};

export const skyStore = createStore<SkyState>()(() => ({
  sky: null,
  key: "",
  chosen: null,
  overlays: DEFAULT_OVERLAYS,
  look: { ra: 0, dec: 0 },
  zoom: 1,
  live: false,
}));

/**
 * How far the view turns from its aim: all the way round east and west (the
 * value folds into -180 to 180), and up or down by this many degrees.
 */
export const LOOK_LIMIT = { ra: 180, dec: 60 };

/** The field's range, as multiples of the plate's own. */
export const ZOOM_LIMIT = { min: 0.75, max: 2.2 };

/** The widest the dome opens, degrees, whatever the plate. */
export const MAX_FOV = 110;

const round2 = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number, limit: number) =>
  round2(Math.min(limit, Math.max(-limit, v)));
/** Degrees folded into -180 to 180 (180 itself stays 180). */
export const fold180 = (v: number) => {
  const f = (((v + 180) % 360) + 360) % 360;
  return round2(f === 0 && v > 0 ? 180 : f - 180);
};

export function setOverlay(key: OverlayKey, on: boolean) {
  const { overlays } = skyStore.getState();
  if (overlays[key] !== on) {
    skyStore.setState({ overlays: { ...overlays, [key]: on } });
  }
}

export function setLook(ra: number, dec: number) {
  const next = {
    ra: fold180(ra),
    dec: clamp(dec, LOOK_LIMIT.dec),
  };
  const { look } = skyStore.getState();
  if (look.ra !== next.ra || look.dec !== next.dec) {
    skyStore.setState({ look: next });
  }
}

export function setZoom(zoom: number) {
  const next = round2(Math.min(ZOOM_LIMIT.max, Math.max(ZOOM_LIMIT.min, zoom)));
  if (skyStore.getState().zoom !== next) skyStore.setState({ zoom: next });
}

/** Back to the figure: the aim, at the plate's own field. */
export function recentre() {
  const { look, zoom } = skyStore.getState();
  if (look.ra !== 0 || look.dec !== 0 || zoom !== 1) {
    skyStore.setState({ look: { ra: 0, dec: 0 }, zoom: 1 });
  }
}

export const setLive = (live: boolean) => {
  if (skyStore.getState().live !== live) skyStore.setState({ live });
};

/** A new plate starts from the atlas's defaults, looking straight at its aim. */
export function resetView() {
  skyStore.setState({
    overlays: DEFAULT_OVERLAYS,
    look: { ra: 0, dec: 0 },
    zoom: 1,
  });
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

/**
 * Points the plate at a figure. The view comes back to the aim as well, so
 * the figure the caption names is the one in the middle of the chart.
 */
export const choose = (chosen: string | null) => {
  const state = skyStore.getState();
  const turned = state.look.ra !== 0 || state.look.dec !== 0;
  if (state.chosen !== chosen || turned) {
    skyStore.setState(
      turned ? { chosen, look: { ra: 0, dec: 0 } } : { chosen }
    );
  }
};
