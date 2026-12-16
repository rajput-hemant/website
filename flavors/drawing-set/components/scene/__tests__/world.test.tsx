// @vitest-environment jsdom
import { pageState } from "@/flavors/drawing-set/lib/scene/page-state";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  geometryDisposals,
  quietCanvas,
} from "@/lib/scene/__tests__/world-harness";
import { sceneInspect } from "@/lib/scene/inspect";
import { emit, sceneStore } from "@/lib/scene/store";

import { createWorld } from "../world";

const clock = vi.hoisted(() => ({ kick: vi.fn(), tween: vi.fn() }));

vi.mock("@/lib/scene/clock", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/scene/clock")>()),
  kick: clock.kick,
  tween: clock.tween,
}));

const turn = () =>
  sceneInspect({ pitch: [-1, 1], zoom: [1, 1], onWake: () => {} });

describe("the Drawing Set chest across a remount", () => {
  beforeEach(() => {
    quietCanvas();
    sceneStore.setState({ route: "home", items: [] });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    clock.kick.mockClear();
    clock.tween.mockClear();
  });

  it("catches up on a route it missed and still hears the store, the page and the ask after detach and attach", () => {
    const world = createWorld(turn());
    const disposed = geometryDisposals(world.root);
    world.attach()();
    expect(disposed).toHaveBeenCalled();

    // A page changed while detached: the camera turns to it on attach.
    sceneStore.setState({ route: "projects" });
    const detach = world.attach();
    expect(clock.tween).toHaveBeenCalledTimes(1);

    sceneStore.setState({ route: "about" });
    expect(clock.tween).toHaveBeenCalledTimes(2);
    clock.kick.mockClear();
    pageState.setState({ entries: [] });
    expect(clock.kick).toHaveBeenCalled();
    clock.kick.mockClear();
    emit({ type: "ask:sent" });
    expect(clock.kick).toHaveBeenCalled();
    detach();
  });

  it("hears nothing once detached", () => {
    const world = createWorld(turn());
    world.attach()();
    clock.kick.mockClear();
    clock.tween.mockClear();
    sceneStore.setState({ route: "work" });
    pageState.setState({ entries: [] });
    emit({ type: "ask:sent" });
    expect(clock.tween).not.toHaveBeenCalled();
    expect(clock.kick).not.toHaveBeenCalled();
  });
});
