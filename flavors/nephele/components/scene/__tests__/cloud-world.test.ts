// @vitest-environment jsdom
import {
  createCloudWorld,
  type Marcher,
} from "@/flavors/nephele/components/scene/cloud-world";
import { look, wind } from "@/flavors/nephele/components/scene/pointer";
import { cloudItem, encodeBoard } from "@/flavors/nephele/lib/atlas/board";
import { carry } from "@/flavors/nephele/lib/atlas/carry";
import { requestGust, takeGust } from "@/flavors/nephele/lib/atlas/gust";
import { setPageHover } from "@/flavors/nephele/lib/atlas/hover";
import {
  BufferGeometry,
  Color,
  Material,
  Object3D,
  Texture,
  WebGLRenderTarget,
} from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sceneStore } from "@/lib/scene/store";

const settled = vi.hoisted(() => ({ last: true }));

vi.mock("@/lib/scene/clock", async (original) => ({
  ...(await original<typeof import("@/lib/scene/clock")>()),
  settle: (moving: boolean) => {
    settled.last = moving;
  },
}));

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
];

beforeEach(() => {
  // jsdom has no 2D canvas; token colours fall back to their defaults.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  document.documentElement.dataset.motion = "on";
  sceneStore.setState({ tier: 2 });
});

afterEach(() => {
  vi.restoreAllMocks();
  sceneStore.setState({ board: null, hovered: null, active: null, tier: 0 });
  setPageHover(-1);
  wind.x = 0;
  wind.y = 0;
  look.over = false;
  look.stir = 0;
  takeGust();
  delete document.documentElement.dataset.motion;
});

const meshesIn = (root: Object3D) => {
  const found: { geometry: unknown; material: unknown }[] = [];
  root.traverse((o: Object3D) => {
    if (
      "isMesh" in o &&
      "geometry" in o &&
      "material" in o &&
      o.geometry instanceof BufferGeometry
    ) {
      found.push({ geometry: o.geometry, material: o.material });
    }
  });
  return found;
};

type World = ReturnType<typeof createCloudWorld>;

/** A renderer that records the march: what it drew into, and what it restored. */
function fakeRenderer() {
  const calls: string[] = [];
  /** Whether the march is drawing into its buffer (the canvas is null). */
  let buffer = false;
  const clear = new Color(0.2, 0.3, 0.4);
  let alpha = 0.5;
  const gl: Marcher = {
    autoClear: true,
    clear: () => {
      calls.push(`clear:${buffer ? "buffer" : "canvas"}`);
    },
    getClearAlpha: () => alpha,
    getClearColor: (out: Color) => out.copy(clear),
    getRenderTarget: () => null,
    render: () => {
      calls.push(`render:${buffer ? "buffer" : "canvas"}`);
    },
    setClearColor: (color, a) => {
      clear.set(color);
      alpha = a ?? 1;
    },
    setRenderTarget: (next) => {
      buffer = next instanceof WebGLRenderTarget;
    },
  };
  return { gl, calls, clear, alpha: () => alpha, buffer: () => buffer };
}

/** Runs frames until the world settles; the frame it did, or -1. */
function run(world: World, seconds: number) {
  for (let i = 0; i < seconds * 20; i++) {
    world.frame(1000, 500, 1 / 20);
    if (!settled.last) return i;
  }
  return -1;
}

describe("the cloud world", () => {
  it("attaches, detaches and attaches again, building from nothing each time", () => {
    const subscribe = vi.spyOn(sceneStore, "subscribe");
    const world = createCloudWorld();
    sceneStore.setState({ board: encodeBoard(sources) });

    // StrictMode: mount, clean up, mount again.
    for (let pass = 1; pass <= 2; pass++) {
      world.attach();
      world.attach();
      expect(subscribe).toHaveBeenCalledTimes(pass);
      world.frame(1000, 500, 1 / 60);
      expect(world.inspect()).toMatchObject({
        built: true,
        attached: true,
        // The two clouds' layers and the buffer laid over the canvas.
        children: 3,
        shown: 0,
        bakes: pass,
      });
      world.detach();
      expect(world.inspect()).toMatchObject({
        built: false,
        attached: false,
        children: 0,
        cached: 0,
      });
    }

    // Detached, nothing reaches it: a frame builds nothing.
    world.frame(1000, 500, 1 / 60);
    expect(world.inspect().built).toBe(false);
    world.dispose();
  });

  it("frees every geometry, program and texture it made when it detaches", () => {
    const world = createCloudWorld();
    sceneStore.setState({ board: encodeBoard(sources) });
    world.attach();
    world.frame(1000, 500, 1 / 60);
    const made = [...meshesIn(world.root), ...meshesIn(world.offscreen)];
    expect(made).toHaveLength(3);
    const geometries = new Set(made.map((m) => m.geometry));
    const materials = new Set(made.map((m) => m.material));
    const geometry = vi.spyOn(BufferGeometry.prototype, "dispose");
    const material = vi.spyOn(Material.prototype, "dispose");
    const texture = vi.spyOn(Texture.prototype, "dispose");
    const buffer = vi.spyOn(WebGLRenderTarget.prototype, "dispose");
    world.detach();
    expect(buffer).toHaveBeenCalledTimes(1);
    expect(geometry).toHaveBeenCalledTimes(geometries.size);
    expect(material).toHaveBeenCalledTimes(materials.size);
    // Two baked volumes and the shared noise.
    expect(texture).toHaveBeenCalledTimes(3);
    expect(meshesIn(world.root)).toHaveLength(0);
    expect(meshesIn(world.offscreen)).toHaveLength(0);
  });

  it("marches into its own buffer under the canvas, and leaves the renderer as it was", () => {
    const world = createCloudWorld();
    sceneStore.setState({ board: encodeBoard(sources, 0), tier: 1 });
    world.attach();
    const r = fakeRenderer();
    world.frame(1000, 500, 1 / 20, r.gl);
    expect(r.calls).toEqual(["clear:buffer", "render:buffer"]);
    // Tier 1 marches at 0.6 of a CSS pixel.
    expect(world.inspect()).toMatchObject({
      marching: true,
      buffer: [600, 300],
    });
    expect(r.buffer()).toBe(false);
    expect(r.gl.autoClear).toBe(true);
    expect(r.alpha()).toBe(0.5);
    expect(r.clear.getHexString()).toBe(
      new Color(0.2, 0.3, 0.4).getHexString()
    );
    // Nothing shown, nothing marched.
    sceneStore.setState({ board: encodeBoard([], -1) });
    r.calls.length = 0;
    world.frame(1000, 500, 1 / 20, r.gl);
    expect(r.calls).toEqual([]);
    expect(world.inspect().marching).toBe(false);
    world.detach();
  });

  it("takes over the plate's cloud formed, condenses later ones, then sleeps", () => {
    const world = createCloudWorld();
    sceneStore.setState({ board: encodeBoard(sources, 1) });
    world.attach();
    // The plate drew this cloud: the live one arrives whole, so the sky is
    // never empty between the poster and the scene.
    world.frame(1000, 500, 1 / 60);
    expect(world.inspect().shown).toBe(1);
    expect(world.inspect().cover).toBe(1);
    world.frame(1000, 500, 1 / 60);
    expect(settled.last).toBe(false);
    // A cloud the page asks for later condenses at its own pace.
    setPageHover(0);
    world.frame(1000, 500, 1 / 60);
    expect(world.inspect().shown).toBe(0);
    expect(settled.last).toBe(true);
    expect(world.inspect().cover).toBeLessThan(0.1);
    const frames = run(world, 20);
    expect(frames).toBeGreaterThan(10);
    expect(world.inspect().cover).toBe(1);
    // Asleep it stays asleep: more frames change nothing.
    world.frame(1000, 500, 1 / 20);
    expect(settled.last).toBe(false);
    // A new page's board is a new plate: its cloud arrives formed too.
    setPageHover(-1);
    sceneStore.setState({ board: encodeBoard(sources, 2) });
    world.frame(1000, 500, 1 / 60);
    expect(world.inspect().shown).toBe(2);
    expect(world.inspect().cover).toBe(1);
    world.detach();
  });

  it("forms at once when the monitor steps the scene down, and sleeps", () => {
    const world = createCloudWorld();
    sceneStore.setState({ board: encodeBoard(sources, 1) });
    world.attach();
    run(world, 20);
    setPageHover(0);
    // Slow frames alone change nothing: scene time is capped per frame and
    // a brief stall (a tab switch, a GC pause) must not pop the cloud in.
    for (let i = 0; i < 4; i++) world.frame(1000, 500, 1 / 30);
    expect(world.inspect().cover).toBeLessThan(0.2);
    expect(settled.last).toBe(true);
    // The monitor's verdict is what hurries it.
    sceneStore.setState({ tier: 1 });
    world.frame(1000, 500, 1 / 30);
    expect(world.inspect().cover).toBe(1);
    world.frame(1000, 500, 1 / 30);
    expect(settled.last).toBe(false);
    // A later change forms at its own pace again.
    setPageHover(2);
    world.frame(1000, 500, 1 / 30);
    expect(world.inspect().shown).toBe(2);
    expect(world.inspect().cover).toBeLessThan(0.1);
    world.detach();
  });

  it("turns the eye toward a hovering pointer and back when it leaves, then sleeps", () => {
    const world = createCloudWorld();
    sceneStore.setState({ board: encodeBoard(sources, 1) });
    world.attach();
    run(world, 20);
    look.over = true;
    look.u = 0.9;
    look.v = 0.2;
    world.frame(1000, 500, 1 / 60);
    expect(settled.last).toBe(true);
    expect(run(world, 60)).toBeGreaterThan(5);
    const leaned = world.inspect().look;
    expect(leaned[0]).toBeGreaterThan(0.2);
    expect(leaned[1]).toBeGreaterThan(0.1);
    // Held still, it rests: the clock may sleep with the pointer over it.
    world.frame(1000, 500, 1 / 60);
    expect(settled.last).toBe(false);
    look.over = false;
    world.frame(1000, 500, 1 / 60);
    expect(settled.last).toBe(true);
    expect(run(world, 80)).toBeGreaterThan(5);
    expect(world.inspect().look).toEqual([0, 0]);
    world.detach();
  });

  it("stirs where the pointer moved, and the stir dies to rest", () => {
    const world = createCloudWorld();
    sceneStore.setState({ board: encodeBoard(sources, 1) });
    world.attach();
    run(world, 20);
    look.u = 0.5;
    look.v = 0.5;
    look.stir = 0.4;
    world.frame(1000, 500, 1 / 60);
    expect(world.inspect().stir).toBeGreaterThan(0.5);
    expect(settled.last).toBe(true);
    expect(run(world, 200)).toBeGreaterThan(10);
    expect(world.inspect().stir).toBe(0);
    // With motion off a move stirs nothing.
    document.documentElement.dataset.motion = "off";
    look.stir = 0.4;
    world.frame(1000, 500, 1 / 60);
    expect(world.inspect().stir).toBe(0);
    world.detach();
  });

  it("follows the page's own cloud and the page's hover, never the scene's", () => {
    const world = createCloudWorld();
    sceneStore.setState({ board: encodeBoard(sources, 1) });
    world.attach();
    world.frame(1000, 500, 1 / 60);
    expect(sceneStore.getState().active).toBe(cloudItem(1));
    run(world, 20);
    sceneStore.setState({ hovered: cloudItem(2) });
    world.frame(1000, 500, 1 / 60);
    expect(sceneStore.getState().active).toBe(cloudItem(1));
    setPageHover(2);
    world.frame(1000, 500, 1 / 60);
    expect(sceneStore.getState().active).toBe(cloudItem(2));
    expect(world.inspect().shown).toBe(2);
    // The one before clears behind the new one.
    expect(world.inspect().clearing).toBeGreaterThan(0);
    expect(run(world, 20)).toBeGreaterThan(0);
    expect(world.inspect().clearing).toBe(0);
    setPageHover(-1);
    world.frame(1000, 500, 1 / 60);
    expect(sceneStore.getState().active).toBe(cloudItem(1));
    // Each cloud is baked once and kept.
    expect(world.inspect().bakes).toBe(2);
    world.detach();
  });

  it("takes a gust from the page, drifts and shears, and settles still", () => {
    const world = createCloudWorld();
    sceneStore.setState({ board: encodeBoard(sources, 0) });
    world.attach();
    run(world, 20);
    expect(settled.last).toBe(false);
    requestGust([0.9, 0.1]);
    for (let i = 0; i < 6; i++) world.frame(1000, 500, 1 / 20);
    expect(settled.last).toBe(true);
    expect(world.inspect().drift).toBeGreaterThan(0);
    expect(world.inspect().shear).toBeGreaterThan(0);
    // The lettered parts are told how far the cloud is carried.
    expect(carry.drift).toBe(world.inspect().drift);
    expect(carry.shear).toBe(world.inspect().shear);
    expect(run(world, 30)).toBeGreaterThan(0);
    expect(world.inspect()).toMatchObject({ drift: 0, shear: 0, wind: 0 });
    expect(carry).toEqual({ drift: 0, shear: 0, lift: 0 });
    requestGust([0.9, 0.4]);
    for (let i = 0; i < 6; i++) world.frame(1000, 500, 1 / 20);
    expect(carry.lift).toBeGreaterThan(0);
    // Gone mid-gust, the parts go back to rest.
    world.detach();
    expect(carry).toEqual({ drift: 0, shear: 0, lift: 0 });
  });

  it("takes the pointer's wind", () => {
    const world = createCloudWorld();
    sceneStore.setState({ board: encodeBoard(sources, 0) });
    world.attach();
    run(world, 20);
    wind.x = -0.8;
    world.frame(1000, 500, 1 / 60);
    expect(world.inspect().wind).toBeLessThan(0);
    expect(wind.x).toBe(0);
    expect(settled.last).toBe(true);
    world.detach();
  });
});
