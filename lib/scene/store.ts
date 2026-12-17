import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

/**
 * The scene contract every edition's 3D shares (docs/flavors/README.md): the store
 * the DOM and the frame loop talk through. It holds no scene content; each
 * edition reads it in its own world and narrows `route` to its own routes.
 */
export type Tier = 0 | 1 | 2;

/** A DOM element marked `data-scene-item`, in document order. */
export type SceneItem = {
  id: string;
  href: string | null;
  /** `data-scene-weight`, default 1 (role tenure in months, for example). */
  weight: number;
  /** `data-scene-label`: text the scene may show for the item. */
  label: string | null;
  /** `data-scene-line`: a colour slot the item belongs to, if any. */
  line: number | null;
};

export type SceneEvent = { type: "ask:sent" };

export type SceneState = {
  /** The edition's scene route for this page, set by its loader. */
  route: string;
  tier: Tier;
  /** Highest tier left after PerformanceMonitor stepped down; never rises. */
  maxTier: Tier;
  /**
   * A session's narrow-viewport DPR above 1 (`narrowDpr`) is still allowed.
   * The monitor's first step down clears it for good, before any tier drop.
   */
  sharp: boolean;
  /** The canvas is attached to a slot and has rendered. */
  live: boolean;
  /** The slot (in viewport mode, any tracked view) intersects the viewport. */
  visible: boolean;
  /** Pointer hover or focus, from a `data-scene-item` or a mesh. */
  hovered: string | null;
  /** Keyboard focus inside an edition's scene nav. */
  focused: string | null;
  /** What the scene currently highlights; mirrored to `data-scene-active`. */
  active: string | null;
  items: SceneItem[];
  /** `data-scene-board` on the slot: the page's own resting text, if any. */
  board: string | null;
  /** Scroll through `[data-scene-section]` (or the page), 0..1. */
  progress: number;
  /** Bumped when the clock wakes after sleeping; resets the perf sampler. */
  wake: number;
  /**
   * Holds on the session scene, from {@link pauseScene}. While above 0 the
   * clock renders nothing and the loader hands every slot back to its poster.
   */
  paused: number;
  navigate: ((href: string) => void) | null;
};

export const sceneStore = createStore<SceneState>()(() => ({
  route: "home",
  tier: 0,
  maxTier: 2,
  sharp: true,
  live: false,
  visible: true,
  hovered: null,
  focused: null,
  active: null,
  items: [],
  board: null,
  progress: 0,
  wake: 0,
  paused: 0,
  navigate: null,
}));

/**
 * Pauses the session scene for a foreign canvas (a lab stage with its own
 * WebGL context, for example): no frames, and slots show their posters until
 * every hold is released. Returns the release, which is safe to call twice.
 */
export function pauseScene(): () => void {
  sceneStore.setState((s) => ({ paused: s.paused + 1 }));
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    sceneStore.setState((s) => ({ paused: Math.max(0, s.paused - 1) }));
  };
}

/** Raw input written by DOM listeners and read by the frame loop. */
export const input = {
  /** Pointer over the canvas, -1..1. */
  px: 0,
  py: 0,
  inside: false,
  movedAt: 0,
  /** Drag in CSS px since it started (or accumulated, per edition). */
  dragX: 0,
  dragY: 0,
  dragging: false,
  tiltX: 0,
  tiltY: 0,
};

export const setHovered = (hovered: string | null) =>
  sceneStore.setState({ hovered });

export const setFocused = (focused: string | null) =>
  sceneStore.setState({ focused });

/** Clears hover only if `id` still owns it. */
export function clearHovered(id: string) {
  if (sceneStore.getState().hovered === id) setHovered(null);
}

const listeners = new Set<(event: SceneEvent) => void>();

/** Fire-and-forget scene events, e.g. `emit({ type: "ask:sent" })`. */
export function emit(event: SceneEvent) {
  for (const listener of listeners) listener(event);
}

export function onSceneEvent(listener: (event: SceneEvent) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSceneStore<T>(selector: (state: SceneState) => T): T {
  return useStore(sceneStore, selector);
}
