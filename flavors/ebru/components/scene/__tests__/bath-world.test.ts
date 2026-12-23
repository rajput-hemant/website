// @vitest-environment jsdom
import {
  createBathWorld,
  type Painter,
} from "@/flavors/ebru/components/scene/bath-world";
import { stylus } from "@/flavors/ebru/components/scene/pointer";
import { firstBand, nextBand } from "@/flavors/ebru/lib/bands";
import { encodeBoard, sheetItem } from "@/flavors/ebru/lib/marbling/board";
import { setPageHover } from "@/flavors/ebru/lib/marbling/hover";
import { recipeState } from "@/flavors/ebru/lib/marbling/recipe-store";
import { request, takeRequest } from "@/flavors/ebru/lib/marbling/requests";
import {
  Color,
  Material,
  Texture,
  WebGLRenderTarget,
  type Object3D,
} from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sceneStore } from "@/lib/scene/store";

const settled = vi.hoisted(() => ({ last: true, calls: 0 }));

vi.mock("@/lib/scene/clock", async (original) => ({
  ...(await original<typeof import("@/lib/scene/clock")>()),
  settle: (moving: boolean) => {
    settled.last = moving;
    settled.calls++;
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
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  document.documentElement.dataset.motion = "on";
  sceneStore.setState({ tier: 2, board: encodeBoard(sources, 0) });
  settled.calls = 0;
});

afterEach(() => {
  vi.restoreAllMocks();
  sceneStore.setState({ board: null, hovered: null, active: null, tier: 0 });
  setPageHover(-1);
  takeRequest();
  stylus.stroke = false;
  stylus.drop = false;
  delete document.documentElement.dataset.motion;
});

/** A renderer that only counts: passes drawn, and what it was left as. */
function fakeRenderer() {
  let target: unknown = null;
  const clear = new Color(0.2, 0.3, 0.4);
  let alpha = 0.5;
  const counts = { render: 0, clear: 0 };
  const gl: Painter = {
    autoClear: true,
    clear: () => {
      counts.clear++;
    },
    getClearAlpha: () => alpha,
    getClearColor: (out: Color) => out.copy(clear),
    getRenderTarget: () =>
      target instanceof WebGLRenderTarget ? target : null,
    render: () => {
      counts.render++;
    },
    setClearColor: (color, a) => {
      clear.set(color);
      alpha = a ?? 1;
    },
    setRenderTarget: (next) => {
      target = next;
    },
  };
  return { gl, counts, clear, alpha: () => alpha, target: () => target };
}

/** One turn of the event loop: the GPU work between frames takes a turn. */
const turn = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Turns until `done`, or gives up. */
async function until(done: () => boolean, max = 200) {
  for (let i = 0; i < max && !done(); i++) await turn();
}

/** The warm-up: the bath shows only once it is done. */
async function warm(world: ReturnType<typeof createBathWorld>, gl: Painter) {
  world.frame(800, 400, 1 / 30, gl);
  await until(() => world.inspect().warm);
  expect(world.inspect().warm).toBe(true);
}

/**
 * Warm, the page's sheet laid made at first sight, then another plate
 * pointed at: the bath lays a sheet over it, and makes the new one.
 */
async function toMaking(
  world: ReturnType<typeof createBathWorld>,
  gl: Painter
) {
  await warm(world, gl);
  world.frame(800, 400, 1 / 30, gl);
  setPageHover(1);
  world.frame(800, 400, 1 / 30, gl);
}

/**
 * Runs frames until the bath is idle (and the made sheet is drawn in
 * full, between frames), or gives up.
 */
async function runUntilIdle(
  world: ReturnType<typeof createBathWorld>,
  gl: Painter,
  max = 600
) {
  if (!world.inspect().warm) await warm(world, gl);
  for (let i = 0; i < max; i++) {
    world.frame(800, 400, 1 / 30, gl);
    if (world.inspect().phase === "idle" && !settled.last) {
      await until(() => !world.inspect().finishing);
      return i;
    }
  }
  return -1;
}

describe("the bath world", () => {
  it("builds only while attached, frees everything on detach, and builds again", () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.frame(800, 400, 1 / 60, gl);
    expect(world.inspect().built).toBe(false);

    world.attach();
    world.frame(800, 400, 1 / 60, gl);
    expect(world.inspect().built).toBe(true);
    expect(world.inspect().dye).toEqual([800, 400]);

    const targets = vi.spyOn(WebGLRenderTarget.prototype, "dispose");
    const materials = vi.spyOn(Material.prototype, "dispose");
    const textures = vi.spyOn(Texture.prototype, "dispose");
    world.detach();
    // Three pairs, the divergence and the making; nine passes; the ops texture.
    expect(targets).toHaveBeenCalledTimes(8);
    expect(materials).toHaveBeenCalledTimes(9);
    expect(textures.mock.calls.length).toBeGreaterThanOrEqual(1);
    expect(world.inspect()).toMatchObject({
      attached: false,
      built: false,
      cached: 0,
      phase: "idle",
    });

    world.attach();
    world.frame(400, 500, 1 / 60, gl);
    expect(world.inspect().built).toBe(true);
    world.dispose();
  });

  it("warms every program between frames before it shows, after the driver's parallel compile", async () => {
    const world = createBathWorld();
    const r = fakeRenderer();
    let done = () => {};
    const compiled = new Promise<void>((resolve) => {
      done = resolve;
    });
    const compileAsync = vi.fn((scene: Object3D) => compiled.then(() => scene));
    const gl: Painter = { ...r.gl, compileAsync };
    world.attach();
    world.frame(800, 400, 1 / 30, gl);
    expect(compileAsync).toHaveBeenCalledTimes(1);
    // Waiting: no passes, and the clock may sleep.
    await turn();
    world.frame(800, 400, 1 / 30, gl);
    expect(r.counts.render).toBe(0);
    expect(settled.last).toBe(false);
    expect(document.documentElement.dataset.ebBath).toBeUndefined();
    done();
    // The walk alone, then every other pass, each once, one pixel, then
    // the page's sheet rough, all between frames.
    await until(() => world.inspect().warm);
    expect(r.counts.render).toBe(10);
    expect(world.inspect().warm).toBe(true);
    expect(document.documentElement.dataset.ebBath).toBe("");
    expect(r.target()).toBeNull();
    expect(r.gl.autoClear).toBe(true);
    // At first sight the sheet lies on the bath made, as drawn: nothing to
    // draw in the frame; it is drawn in full in bands between frames.
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect()).toMatchObject({
      phase: "idle",
      rough: true,
      finishing: true,
    });
    expect(r.counts.render).toBe(10);
    world.detach();
    expect(document.documentElement.dataset.ebBath).toBeUndefined();
    expect(world.inspect().warm).toBe(false);
  });

  it("keeps its programs over a resize or a tier step, and makes new targets", async () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    await warm(world, gl);
    const targets = vi.spyOn(WebGLRenderTarget.prototype, "dispose");
    const materials = vi.spyOn(Material.prototype, "dispose");
    world.frame(600, 300, 1 / 30, gl);
    sceneStore.setState({ tier: 1 });
    world.frame(600, 300, 1 / 30, gl);
    expect(materials).not.toHaveBeenCalled();
    expect(targets).toHaveBeenCalledTimes(16);
    // A small stage keeps the canvas's full density on the lighter tier.
    expect(world.inspect()).toMatchObject({
      warm: true,
      dye: [600, 300],
      flow: [128, 64],
    });
    // A large one is thinned to the tier's most pixels.
    world.frame(1600, 800, 1 / 30, gl);
    const [dw = 0, dh = 0] = world.inspect().dye ?? [];
    expect(dw * dh).toBeLessThanOrEqual(420_000 * 1.01);
    expect(dw).toBeGreaterThan(800);
    world.dispose();
  });

  it("restores the renderer's state after every frame", async () => {
    const world = createBathWorld();
    const r = fakeRenderer();
    world.attach();
    await warm(world, r.gl);
    world.frame(800, 400, 1 / 60, r.gl);
    expect(r.counts.render).toBeGreaterThan(0);
    expect(r.gl.autoClear).toBe(true);
    expect(r.alpha()).toBe(0.5);
    expect(r.clear.r).toBeCloseTo(0.2);
    expect(r.target()).toBeNull();
    world.dispose();
  });

  it("shows the page's sheet made at first sight, and is still at once", async () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    await warm(world, gl);
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect()).toMatchObject({ inBath: 0, phase: "idle" });
    expect(settled.last).toBe(false);
    await until(() => !world.inspect().finishing);
    expect(world.inspect()).toMatchObject({ rough: false, finishing: false });
    world.dispose();
  });

  it("lays, lifts and makes a sheet pointed at, then settles so the clock sleeps", async () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    await toMaking(world, gl);
    expect(world.inspect().phase).toBe("lay");
    expect(settled.last).toBe(true);
    expect(await runUntilIdle(world, gl)).toBeGreaterThan(10);
    expect(world.inspect()).toMatchObject({ inBath: 1, phase: "idle" });
    // Still: no more passes are asked for.
    const calls = settled.calls;
    world.frame(800, 400, 1 / 30, gl);
    expect(settled.last).toBe(false);
    expect(settled.calls).toBe(calls + 1);
    world.dispose();
  });

  it("keeps a pull asked while the sheet is being made, finishes the making and then pulls", async () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    await toMaking(world, gl);
    // Into the making.
    for (let i = 0; i < 60 && world.inspect().phase !== "make"; i++)
      world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().phase).toBe("make");
    request("pull");
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().pullQueued).toBe(true);
    expect(recipeState().waiting).toBe(true);
    // The clock is kept awake while the pull waits.
    expect(settled.last).toBe(true);
    for (let i = 0; i < 20 && !world.inspect().pulling; i++)
      world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect()).toMatchObject({ pulling: true, pullQueued: false });
    expect(recipeState().waiting).toBe(false);
    world.dispose();
  });

  it("shows the making at half density, then draws the made sheet in full in bands between frames", async () => {
    const world = createBathWorld();
    const r = fakeRenderer();
    world.attach();
    await toMaking(world, r.gl);
    let sawRough = false;
    for (let i = 0; i < 600; i++) {
      world.frame(800, 400, 1 / 30, r.gl);
      const { phase, rough, finishing } = world.inspect();
      if (phase === "make" && rough) sawRough = true;
      // Once made, the rough sheet shows only while the full one is drawn.
      if (phase === "idle") expect(rough).toBe(finishing);
      if (phase === "idle") break;
    }
    expect(sawRough).toBe(true);
    expect(world.inspect()).toMatchObject({ rough: true, finishing: true });
    // The bands are drawn between frames: no frame is asked for meanwhile.
    expect(settled.last).toBe(false);
    const before = world.inspect().passes;
    await until(() => !world.inspect().finishing);
    expect(world.inspect().passes - before).toBeGreaterThan(2);
    expect(world.inspect()).toMatchObject({
      phase: "idle",
      rough: false,
      finishing: false,
    });
    expect(r.target()).toBeNull();
    expect(r.gl.autoClear).toBe(true);
    world.dispose();
  });

  it("sizes a band from how long the last took", () => {
    // Done at the first look, and quickly: doubles, up to the most.
    expect(nextBand(16, 5, true, 400)).toBe(32);
    expect(nextBand(300, 5, true, 400)).toBe(400);
    // Done at the first look but slowly (every frame waits on the GPU):
    // keeps its size, neither growing nor collapsing.
    expect(nextBand(16, 90, true, 400)).toBe(16);
    // Still drawing at the first look, and long: halves, never below 1.
    expect(nextBand(16, 80, false, 400)).toBe(8);
    expect(nextBand(1, 200, false, 400)).toBe(1);
    // Neither quick nor slow keeps it.
    expect(nextBand(16, 30, false, 400)).toBe(16);
    // The first band has no time to go by.
    expect(nextBand(16, -1, true, 400)).toBe(16);
    // A first band is about 16 thousand pixels.
    expect(firstBand(1024)).toBe(16);
    expect(firstBand(0)).toBe(16384);
  });

  it("holds the stylus off while the made sheet is drawn, and drops a new sheet's bands", async () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    await warm(world, gl);
    for (let i = 0; i < 600 && world.inspect().phase !== "idle"; i++)
      world.frame(800, 400, 1 / 30, gl);
    while (world.inspect().phase !== "idle" || !world.inspect().finishing)
      world.frame(800, 400, 1 / 30, gl);
    stylus.stroke = true;
    stylus.x0 = 0.2;
    stylus.y0 = 0.5;
    stylus.x1 = 0.4;
    stylus.y1 = 0.5;
    world.frame(800, 400, 1 / 30, gl);
    expect(stylus.stroke).toBe(false);
    expect(world.inspect().energy).toBe(0);
    // Another sheet asked for: the bands stop, the rough one stays laid over.
    setPageHover(1);
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect()).toMatchObject({
      phase: "lay",
      finishing: false,
      rough: true,
    });
    world.dispose();
  });

  it("finishes the making at once when the tier steps down, not by the wall clock", async () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    await toMaking(world, gl);
    expect(world.inspect().phase).toBe("lay");
    sceneStore.setState({ tier: 1 });
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().phase).toBe("idle");
    expect(world.inspect().inBath).toBe(1);
    world.dispose();
  });

  it("follows the page's hover, not the store's", async () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    await runUntilIdle(world, gl);
    sceneStore.setState({ hovered: sheetItem(2) });
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().next).toBe(0);

    setPageHover(1);
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().next).toBe(1);
    expect(sceneStore.getState().active).toBe(sheetItem(1));
    await runUntilIdle(world, gl);
    expect(world.inspect().inBath).toBe(1);

    setPageHover(-1);
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().next).toBe(0);
    world.dispose();
  });

  it("starts clean on a new page's board", async () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    await runUntilIdle(world, gl);
    sceneStore.setState({ board: encodeBoard(sources, 2) });
    expect(world.inspect()).toMatchObject({ inBath: -1, cached: 0 });
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().next).toBe(2);
    world.dispose();
  });

  it("lets the stylus stir the size only once the sheet is made, and stills again", async () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    await warm(world, gl);
    world.frame(800, 400, 1 / 30, gl);
    stylus.stroke = true;
    stylus.x0 = 0.2;
    stylus.y0 = 0.5;
    stylus.x1 = 0.4;
    stylus.y1 = 0.5;
    world.frame(800, 400, 1 / 30, gl);
    // Mid-making, the stroke is taken and ignored.
    expect(stylus.stroke).toBe(false);
    expect(world.inspect().energy).toBe(0);

    await runUntilIdle(world, gl);
    stylus.stroke = true;
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().energy).toBeGreaterThan(0);
    expect(settled.last).toBe(true);
    expect(await runUntilIdle(world, gl)).toBeGreaterThan(0);
    expect(world.inspect().energy).toBe(0);
    world.dispose();
  });

  it("pulls the sheet again on request, and with motion off shows it made at once", async () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    await runUntilIdle(world, gl);
    request("again");
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().phase).not.toBe("idle");

    document.documentElement.dataset.motion = "off";
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().phase).toBe("idle");
    world.dispose();
  });
});
