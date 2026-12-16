// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  flipTheme,
  geometryDisposals,
  quietCanvas,
} from "@/lib/scene/__tests__/world-harness";
import { emit, sceneStore } from "@/lib/scene/store";

import { sharedAtlas } from "../flaps";
import { createWorld } from "../world";

const clock = vi.hoisted(() => ({ kick: vi.fn() }));

vi.mock("@/lib/scene/clock", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/scene/clock")>()),
  kick: clock.kick,
}));

describe("the Timetable indicator across a remount", () => {
  beforeEach(() => {
    quietCanvas();
    sceneStore.setState({
      route: "home",
      items: [],
      hovered: null,
      active: null,
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    clock.kick.mockClear();
  });

  it("still follows the store, the theme and the ask notice after detach and attach", async () => {
    const world = createWorld("HANDLE");
    const disposed = geometryDisposals(world.root);
    const atlasFreed = vi.fn();
    sharedAtlas().texture.addEventListener("dispose", atlasFreed);
    world.attach()();
    expect(disposed).toHaveBeenCalled();
    expect(atlasFreed).not.toHaveBeenCalled();

    const detach = world.attach();
    // The indicator mirrors the lit item back into the store.
    sceneStore.setState({
      items: [{ id: "role:a", href: null, weight: 1, label: "A", line: 2 }],
      hovered: "role:a",
    });
    expect(sceneStore.getState().active).toBe("role:a");
    clock.kick.mockClear();
    emit({ type: "ask:sent" });
    expect(clock.kick).toHaveBeenCalled();
    clock.kick.mockClear();
    await flipTheme();
    expect(clock.kick).toHaveBeenCalled();
    detach();
  });

  it("hears nothing once detached", async () => {
    const world = createWorld("HANDLE");
    world.attach()();
    clock.kick.mockClear();
    sceneStore.setState({
      items: [{ id: "role:b", href: null, weight: 1, label: "B", line: 1 }],
      hovered: "role:b",
    });
    expect(sceneStore.getState().active).toBeNull();
    emit({ type: "ask:sent" });
    await flipTheme();
    expect(clock.kick).not.toHaveBeenCalled();
  });
});
