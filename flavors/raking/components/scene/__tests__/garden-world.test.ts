// @vitest-environment jsdom
import { createGardenWorld } from "@/flavors/raking/components/scene/garden-world";
import { setPlan } from "@/flavors/raking/components/scene/plan-turn";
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

/** The gravel shader's trough shade. */
const cavity = (root: { children: unknown[] }) => {
  for (const m of meshes(root)) {
    if (!(m instanceof Mesh) || !(m.material instanceof ShaderMaterial))
      continue;
    const u: unknown = m.material.uniforms.uCavity?.value;
    if (typeof u === "number") return u;
  }
  return null;
};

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

  it("keeps a pressed stroke, and the next plate of the garden takes it", () => {
    const world = createGardenWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources) });
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    rake.lifted = true;
    rake.pressed = true;
    rake.u = 0.2;
    rake.v = 0.96;
    rake.moved = true;
    world.frame(camera, 1000, 500, 1 / 60);
    rake.u = 0.45;
    rake.moved = true;
    world.frame(camera, 1000, 500, 1 / 60);
    rake.pressed = false;
    const field = world.field();
    for (let i = 0; i < 60 * 30 && (field?.peak() ?? 0) > 0; i++) {
      world.frame(camera, 1000, 500, 1 / 20);
    }
    // Settled, yet still in the gravel.
    expect(field?.peak()).toBe(0);
    expect(field?.kept()).toBe(true);
    const raked = (f: typeof field) =>
      f
        ? f.data.filter((_, k) => k % 4 === 0 && (f.data[k] ?? 0) > 0).length
        : 0;
    expect(raked(field)).toBeGreaterThan(0);
    // The next page's plate of the same garden: the world is put away and
    // set out again, as a client navigation does.
    world.detach();
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    const next = world.field();
    expect(next).not.toBe(field);
    expect(next?.kept()).toBe(true);
    expect(raked(next)).toBeGreaterThan(0);
    world.detach();
  });

  it("sets the stone plan on its own and walks the eye round to its turn", () => {
    const world = createGardenWorld();
    const camera = new PerspectiveCamera();
    const groups = [
      {
        slug: "languages",
        name: "",
        status: "",
        year: null,
        stack: 4,
        featured: false,
      },
      {
        slug: "frontend",
        name: "",
        status: "",
        year: null,
        stack: 20,
        featured: false,
      },
    ];
    // A frame every 16 ms of the wall clock.
    let now = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => (now += 16));
    setPlan({ turn: 0, picked: 1 });
    sceneStore.setState({ board: encodeBoard(groups, -1, "plan") });
    world.attach();
    world.frame(camera, 600, 600, 1 / 60);
    expect(camera.fov).toBe(26);
    expect(meshes(world.root)).toHaveLength(2);
    // The plan's troughs keep a shade of their own, so its rows read at
    // every turn of its light; a plate's gravel has none.
    expect(cavity(world.root)).toBeGreaterThan(0);
    expect(camera.position.z).toBeGreaterThan(0);
    expect(Math.abs(camera.position.x)).toBeLessThan(1e-6);
    // The picked stone is ringed.
    expect(sceneStore.getState().active).toBe(stoneItem(1));
    // Turned a quarter clockwise, the eye goes east, easing there.
    setPlan({ turn: 90 });
    world.frame(camera, 600, 600, 1 / 60);
    const partway = camera.position.x;
    expect(partway).toBeGreaterThan(0);
    for (let i = 0; i < 200; i++) world.frame(camera, 600, 600, 1 / 60);
    expect(camera.position.x).toBeGreaterThan(partway);
    expect(Math.abs(camera.position.z)).toBeLessThan(1e-3);
    setPlan({ turn: 0, picked: 0 });
    sceneStore.setState({ board: encodeBoard(sources, -1) });
    world.frame(camera, 600, 600, 1 / 60);
    expect(cavity(world.root)).toBe(0);
    world.detach();
  });
});
