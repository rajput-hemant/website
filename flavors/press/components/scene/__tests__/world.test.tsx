// @vitest-environment jsdom
import { VIEW_EVENT } from "@/flavors/press/lib/scene/views";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  flipTheme,
  geometryDisposals,
  quietCanvas,
} from "@/lib/scene/__tests__/world-harness";
import { sceneStore } from "@/lib/scene/store";

import { createWorld } from "../world";

const clock = vi.hoisted(() => ({ kick: vi.fn() }));

vi.mock("@/lib/scene/clock", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/scene/clock")>()),
  kick: clock.kick,
}));

describe("the press across a remount", () => {
  beforeEach(() => {
    quietCanvas();
    sceneStore.setState({ route: "home", hovered: null });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    clock.kick.mockClear();
  });

  it("still hears the store, the theme and the 404's refeed after detach and attach", async () => {
    const world = createWorld("AB");
    const disposed = geometryDisposals(world.root);
    world.attach()();
    expect(disposed).toHaveBeenCalled();

    const detach = world.attach();
    clock.kick.mockClear();
    sceneStore.setState({ route: "work" });
    expect(clock.kick).toHaveBeenCalled();
    clock.kick.mockClear();
    dispatchEvent(new Event(VIEW_EVENT.feed));
    expect(clock.kick).toHaveBeenCalled();
    clock.kick.mockClear();
    await flipTheme();
    expect(clock.kick).toHaveBeenCalled();
    detach();
  });

  it("hears nothing once detached", async () => {
    const world = createWorld("AB");
    world.attach()();
    clock.kick.mockClear();
    sceneStore.setState({ route: "about" });
    dispatchEvent(new Event(VIEW_EVENT.feed));
    await flipTheme();
    expect(clock.kick).not.toHaveBeenCalled();
  });
});
