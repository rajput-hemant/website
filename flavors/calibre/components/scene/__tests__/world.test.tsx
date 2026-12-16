// @vitest-environment jsdom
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

describe("the Calibre movement across a remount", () => {
  beforeEach(() => {
    quietCanvas();
    sceneStore.setState({ route: "home", board: "4:0", hovered: null });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    clock.kick.mockClear();
  });

  it("still follows the store and the theme after detach and attach", async () => {
    const world = createWorld(
      () => false,
      () => {}
    );
    const detach = world.attach();
    const before = meshCount(world.root);
    const disposed = geometryDisposals(world.root);
    detach();
    expect(disposed).toHaveBeenCalled();

    // Changed while detached: the next attach catches up.
    sceneStore.setState({ board: "9:3" });
    const reattached = world.attach();
    const nine = meshCount(world.root);
    expect(nine).toBeGreaterThan(before);

    // And it still hears the store...
    sceneStore.setState({ board: "4:0" });
    expect(meshCount(world.root)).toBe(before);

    // ...and the theme.
    clock.kick.mockClear();
    await flipTheme();
    expect(clock.kick).toHaveBeenCalled();
    reattached();
  });

  it("hears nothing once detached", async () => {
    const world = createWorld(
      () => false,
      () => {}
    );
    world.attach()();
    const before = meshCount(world.root);
    clock.kick.mockClear();
    sceneStore.setState({ board: "9:3" });
    await flipTheme();
    expect(meshCount(world.root)).toBe(before);
    expect(clock.kick).not.toHaveBeenCalled();
  });
});
