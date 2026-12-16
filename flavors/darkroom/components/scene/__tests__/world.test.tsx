// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  flipTheme,
  geometryDisposals,
  quietCanvas,
} from "@/lib/scene/__tests__/world-harness";
import { sceneStore } from "@/lib/scene/store";

import { createWorld } from "../world";

const clock = vi.hoisted(() => ({ kick: vi.fn(), tween: vi.fn() }));

vi.mock("@/lib/scene/clock", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/scene/clock")>()),
  kick: clock.kick,
  tween: clock.tween,
}));

describe("the Darkroom tray across a remount", () => {
  beforeEach(() => {
    quietCanvas();
    sceneStore.setState({ route: "home", board: null });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    clock.kick.mockClear();
    clock.tween.mockClear();
  });

  it("develops a new print and follows the theme after detach and attach", async () => {
    const world = createWorld(() => false);
    const disposed = geometryDisposals(world.root);
    world.attach()();
    expect(disposed).toHaveBeenCalled();

    // A page changed while detached: the next attach lays its sheet.
    clock.tween.mockClear();
    sceneStore.setState({ route: "projects" });
    const detach = world.attach();
    expect(clock.tween).toHaveBeenCalledTimes(1);

    // And it still hears the store and the theme.
    sceneStore.setState({ route: "about" });
    expect(clock.tween).toHaveBeenCalledTimes(2);
    clock.kick.mockClear();
    await flipTheme();
    expect(clock.kick).toHaveBeenCalled();
    detach();
  });

  it("hears nothing once detached", async () => {
    const world = createWorld(() => false);
    world.attach()();
    clock.kick.mockClear();
    clock.tween.mockClear();
    sceneStore.setState({ route: "work" });
    await flipTheme();
    expect(clock.tween).not.toHaveBeenCalled();
    expect(clock.kick).not.toHaveBeenCalled();
  });
});
