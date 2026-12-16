// @vitest-environment jsdom
import type { Rig } from "@/flavors/runout/components/scene/rig";
import { mountWorld } from "@/flavors/runout/components/scene/world";
import { deckStore, resetDeck } from "@/flavors/runout/lib/deck";
import { releasesOf } from "@/flavors/runout/lib/release";
import {
  encodeBoard,
  releaseItem,
  stageRelease,
} from "@/flavors/runout/lib/stage";
import {
  BufferGeometry,
  Group,
  Material,
  PerspectiveCamera,
  Texture,
} from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { projects } from "@/content/fallback";
import { sceneStore } from "@/lib/scene/store";

const board = encodeBoard({
  current: 0,
  releases: releasesOf(projects, "HR").map((r) =>
    stageRelease(r, "Ada Lovelace", "HR")
  ),
});

/** Counts live subscriptions on a zustand store by wrapping `subscribe`. */
function countSubscriptions(store: {
  subscribe: (listener: never) => () => void;
}) {
  let live = 0;
  const original = store.subscribe.bind(store);
  vi.spyOn(store, "subscribe").mockImplementation((listener) => {
    live += 1;
    const off = original(listener);
    return () => {
      live -= 1;
      off();
    };
  });
  return () => live;
}

beforeEach(() => {
  // jsdom has no 2D canvas: the rig must cope with a null context.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  document.documentElement.dataset.motion = "on";
  sceneStore.setState({ board, tier: 2, hovered: null, active: null });
  resetDeck();
});

afterEach(() => {
  vi.restoreAllMocks();
  sceneStore.setState({ board: null, hovered: null, active: null });
});

describe("the stage world", () => {
  it("attaches on mount and detaches everything on cleanup, twice over (StrictMode)", () => {
    const scene = countSubscriptions(sceneStore);
    const deck = countSubscriptions(deckStore);
    const geometries = vi.spyOn(BufferGeometry.prototype, "dispose");
    const materials = vi.spyOn(Material.prototype, "dispose");
    const group = new Group();
    let rigs = 0;
    const onRig = (rig: unknown) => {
      if (rig) rigs += 1;
    };

    const first = mountWorld(group, onRig);
    expect(scene()).toBe(1);
    expect(deck()).toBe(1);
    expect(group.children).toHaveLength(1);
    first();
    expect(scene()).toBe(0);
    expect(deck()).toBe(0);
    expect(group.children).toHaveLength(0);
    expect(geometries).toHaveBeenCalled();
    expect(materials).toHaveBeenCalled();

    const second = mountWorld(group, onRig);
    expect(rigs).toBe(2);
    expect(group.children).toHaveLength(1);
    second();
    expect(scene()).toBe(0);
    expect(group.children).toHaveLength(0);
  });

  it("shows the board's release, then comes to rest so the clock can sleep", () => {
    const group = new Group();
    const held: { rig: Rig | null } = { rig: null };
    const off = mountWorld(group, (rig) => {
      held.rig = rig;
    });
    const camera = new PerspectiveCamera(14, 1.6);
    const rig = held.rig;
    if (!rig) throw new Error("no rig");
    const step = rig.frame;
    expect(step(1 / 60, camera)).toBe(true);
    expect(sceneStore.getState().active).toBe(releaseItem("r1001"));
    let busy = true;
    let frames = 0;
    for (; frames < 60 * 30 && busy; frames++) busy = step(1 / 60, camera);
    expect(busy).toBe(false);
    // The few arrival turns, then a coast that ends with the label upright.
    expect(frames).toBeGreaterThan(60 * 4);
    expect(rig.root.getObjectByName("spin")?.rotation.y).toBe(0);
    off();
  });

  it("swaps to a hovered release and frees textures past the cache", () => {
    const disposed = vi.spyOn(Texture.prototype, "dispose");
    const group = new Group();
    const held: { rig: Rig | null } = { rig: null };
    const off = mountWorld(group, (rig) => {
      held.rig = rig;
    });
    const rig = held.rig;
    if (!rig) throw new Error("no rig");
    const step = rig.frame;
    const camera = new PerspectiveCamera(14, 1.6);
    for (const key of ["r1002", "r1003", "r1004", "r1005", "r1006", "r1007"]) {
      sceneStore.setState({ hovered: releaseItem(key) });
      for (let i = 0; i < 120; i++) step(1 / 60, camera);
      expect(sceneStore.getState().active).toBe(releaseItem(key));
    }
    expect(disposed).toHaveBeenCalled();
    off();
  });

  it("stops a play after its limit", () => {
    const group = new Group();
    const held: { rig: Rig | null } = { rig: null };
    const off = mountWorld(group, (rig) => {
      held.rig = rig;
    });
    const rig = held.rig;
    if (!rig) throw new Error("no rig");
    const step = rig.frame;
    const camera = new PerspectiveCamera(14, 1.6);
    deckStore.setState({ playing: true });
    for (let i = 0; i < 20 * 100; i++) step(1 / 20, camera);
    expect(deckStore.getState().playing).toBe(false);
    off();
  });
});
