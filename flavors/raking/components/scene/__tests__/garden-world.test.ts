// @vitest-environment jsdom
import { createGardenWorld } from "@/flavors/raking/components/scene/garden-world";
import { rake } from "@/flavors/raking/components/scene/pointer";
import { encodeBoard, stoneItem } from "@/flavors/raking/lib/garden/model";
import {
  BufferGeometry,
  DataTexture,
  Mesh,
  PerspectiveCamera,
  ShaderMaterial,
} from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sceneStore } from "@/lib/scene/store";

const sources = [
  {
    slug: "alpha",
    name: "Alpha",
    status: "active",
    year: 2024,
    stack: 4,
    featured: true,
  },
  {
    slug: "beta",
    name: "Beta",
    status: "archived",
    year: 2019,
    stack: 2,
    featured: false,
  },
  {
    slug: "gamma",
    name: "Gamma",
    status: "wip",
    year: null,
    stack: 0,
    featured: false,
  },
  {
    slug: "delta",
    name: "Delta",
    status: "maintained",
    year: 2021,
    stack: 6,
    featured: false,
  },
];

beforeEach(() => {
  // jsdom has no 2D canvas; token colours fall back to their defaults.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  document.documentElement.dataset.motion = "on";
});

afterEach(() => {
  vi.restoreAllMocks();
  sceneStore.setState({ board: null, hovered: null, active: null });
  delete document.documentElement.dataset.motion;
});

const meshes = (root: { children: unknown[] }) =>
  root.children.filter((c) => c instanceof Mesh);

describe("the garden world", () => {
  it("attaches, detaches and attaches again, building from nothing each time", () => {
    const subscribe = vi.spyOn(sceneStore, "subscribe");
    const world = createGardenWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources) });

    // StrictMode: mount, clean up, mount again.
    for (let pass = 1; pass <= 2; pass++) {
      world.attach();
      world.attach();
      expect(subscribe).toHaveBeenCalledTimes(pass);
      world.frame(camera, 1000, 500, 1 / 60);
      expect(world.inspect()).toMatchObject({
        built: true,
        attached: true,
        children: 2,
      });
      // The camera sits on the veranda, looking down the garden.
      expect(camera.fov).toBe(19);
      expect(camera.position.y).toBeGreaterThan(0.5);
      world.detach();
      expect(world.inspect()).toMatchObject({
        built: false,
        attached: false,
        children: 0,
      });
    }

    // Detached, nothing reaches it: a frame builds nothing.
    sceneStore.setState({ board: encodeBoard(sources.slice(0, 1)) });
    world.frame(camera, 1000, 500, 1 / 60);
    expect(world.inspect().built).toBe(false);
    world.dispose();
  });

  it("frees every geometry, texture and program it made when it detaches", () => {
    const world = createGardenWorld();
    sceneStore.setState({ board: encodeBoard(sources) });
    world.attach();
    world.frame(new PerspectiveCamera(), 1000, 500, 1 / 60);
    expect(meshes(world.root)).toHaveLength(2);
    const geometry = vi.spyOn(BufferGeometry.prototype, "dispose");
    const texture = vi.spyOn(DataTexture.prototype, "dispose");
    const material = vi.spyOn(ShaderMaterial.prototype, "dispose");
    world.detach();
    expect(geometry).toHaveBeenCalledTimes(2);
    expect(texture).toHaveBeenCalledTimes(1);
    expect(material).toHaveBeenCalledTimes(2);
  });

  it("builds again for the other plate shape", () => {
    const world = createGardenWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources) });
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    world.frame(camera, 390, 488, 1 / 60);
    expect(camera.fov).toBe(30);
    expect(meshes(world.root)).toHaveLength(2);
    world.detach();
  });

  it("builds only the gravel for an empty garden", () => {
    const world = createGardenWorld();
    sceneStore.setState({ board: encodeBoard([]) });
    world.attach();
    world.frame(new PerspectiveCamera(), 390, 488, 1 / 60);
    expect(meshes(world.root)).toHaveLength(1);
    world.detach();
  });

  it("rakes under the pointer, then settles and lets the clock sleep", () => {
    const world = createGardenWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources) });
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    // A stroke across the near gravel, below every stone.
    rake.lifted = true;
    rake.pressed = true;
    rake.u = 0.2;
    rake.v = 0.96;
    rake.moved = true;
    world.frame(camera, 1000, 500, 1 / 60);
    rake.u = 0.45;
    rake.moved = true;
    world.frame(camera, 1000, 500, 1 / 60);
    const field = world.field();
    expect(field?.peak()).toBeGreaterThan(0.5);
    rake.pressed = false;
    for (let i = 0; i < 60 * 30 && (field?.peak() ?? 0) > 0; i++) {
      world.frame(camera, 1000, 500, 1 / 20);
    }
    expect(field?.peak()).toBe(0);
    world.detach();
  });

  it("rings the stone a key row points at", () => {
    const world = createGardenWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources, 1) });
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    expect(sceneStore.getState().active).toBe(stoneItem(1));
    sceneStore.setState({ hovered: stoneItem(3) });
    world.frame(camera, 1000, 500, 1 / 60);
    expect(sceneStore.getState().active).toBe(stoneItem(3));
    world.detach();
  });
});
