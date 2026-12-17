// @vitest-environment jsdom
import { createMobileWorld } from "@/flavors/equipoise/components/scene/mobile-world";
import { encodeBoard } from "@/flavors/equipoise/lib/mobile/model";
import { BufferGeometry, Mesh, PerspectiveCamera } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sceneStore } from "@/lib/scene/store";

const sources = [
  { slug: "alpha", name: "Alpha", status: "active", year: 2024 },
  { slug: "beta", name: "Beta", status: "archived", year: 2019 },
  { slug: "gamma", name: "Gamma", status: "wip", year: "soon" },
];

beforeEach(() => {
  // jsdom has no 2D canvas; token colours fall back to their defaults.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  vi.restoreAllMocks();
  sceneStore.setState({ board: null, hovered: null, active: null });
});

describe("the mobile world", () => {
  it("subscribes on attach and lets go of everything on detach, twice over", () => {
    const subscribe = vi.spyOn(sceneStore, "subscribe");
    const world = createMobileWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources) });

    // StrictMode: mount, clean up, mount again.
    for (let pass = 1; pass <= 2; pass++) {
      world.attach();
      world.attach();
      expect(subscribe).toHaveBeenCalledTimes(pass);
      world.frame(camera, 500, 600, 1 / 60);
      expect(world.inspect()).toEqual({
        built: true,
        attached: true,
        children: 4,
      });
      world.detach();
      expect(world.inspect()).toEqual({
        built: false,
        attached: false,
        children: 0,
      });
    }

    // Detached, the store no longer reaches it: a new board builds nothing.
    sceneStore.setState({ board: encodeBoard(sources.slice(0, 1)) });
    world.frame(camera, 500, 600, 1 / 60);
    expect(world.inspect().built).toBe(false);
    world.dispose();
  });

  it("frees the geometry it built when it detaches", () => {
    const world = createMobileWorld();
    sceneStore.setState({ board: encodeBoard(sources) });
    world.attach();
    world.frame(new PerspectiveCamera(), 500, 600, 1 / 60);
    expect(world.root.children.filter((c) => c instanceof Mesh)).toHaveLength(
      4
    );
    const disposed = vi.spyOn(BufferGeometry.prototype, "dispose");
    world.detach();
    expect(disposed).toHaveBeenCalledTimes(2);
  });

  it("builds nothing for an empty stack and still settles", () => {
    const world = createMobileWorld();
    sceneStore.setState({ board: encodeBoard([]) });
    world.attach();
    expect(() =>
      world.frame(new PerspectiveCamera(), 390, 468, 1 / 60)
    ).not.toThrow();
    world.detach();
  });
});
