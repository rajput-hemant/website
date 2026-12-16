// @vitest-environment jsdom
import { encodeBoard } from "@/flavors/maquette/lib/model";
import { sunStore } from "@/flavors/maquette/lib/sun-store";
import { BasicShadowMap, NoToneMapping } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  flipTheme,
  geometryDisposals,
  meshCount,
  quietCanvas,
} from "@/lib/scene/__tests__/world-harness";
import { sceneStore } from "@/lib/scene/store";

import { createWorld } from "../world";

const clock = vi.hoisted(() => ({ kick: vi.fn() }));

vi.mock("@/lib/scene/clock", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/scene/clock")>()),
  kick: clock.kick,
}));

/** Only the renderer settings the world writes; no GL context in jsdom. */
const gl = () => ({
  shadowMap: { enabled: false, type: BasicShadowMap },
  toneMapping: NoToneMapping,
});

const twoBlocks = encodeBoard({
  focus: null,
  blocks: [
    { id: "a", cols: 2, rows: 2, storeys: 3, material: "card", i: 1, j: 1 },
    { id: "b", cols: 2, rows: 2, storeys: 2, material: "foam", i: 6, j: 4 },
  ],
});

describe("the Maquette site across a remount", () => {
  beforeEach(() => {
    quietCanvas();
    sceneStore.setState({ route: "home", board: null, hovered: null });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    clock.kick.mockClear();
  });

  it("builds the page's site and follows the sun and theme after detach and attach", async () => {
    const world = createWorld(gl(), () => false);
    const empty = meshCount(world.root);
    const disposed = geometryDisposals(world.root);
    world.attach()();
    expect(disposed).toHaveBeenCalled();

    // A board set while detached: the next attach builds it.
    sceneStore.setState({ board: twoBlocks });
    const detach = world.attach();
    expect(meshCount(world.root)).toBeGreaterThan(empty);

    // And it still hears the store, the sun and the theme.
    sceneStore.setState({ board: null });
    expect(meshCount(world.root)).toBe(empty);
    clock.kick.mockClear();
    sunStore.setState({ minutes: 600 });
    expect(clock.kick).toHaveBeenCalled();
    clock.kick.mockClear();
    await flipTheme();
    expect(clock.kick).toHaveBeenCalled();
    detach();
  });

  it("hears nothing once detached", async () => {
    const world = createWorld(gl(), () => false);
    world.attach()();
    const before = meshCount(world.root);
    clock.kick.mockClear();
    sceneStore.setState({ board: twoBlocks });
    sunStore.setState({ minutes: 700 });
    await flipTheme();
    expect(meshCount(world.root)).toBe(before);
    expect(clock.kick).not.toHaveBeenCalled();
  });
});
