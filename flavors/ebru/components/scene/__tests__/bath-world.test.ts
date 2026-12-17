// @vitest-environment jsdom
import {
  createBathWorld,
  type Painter,
} from "@/flavors/ebru/components/scene/bath-world";
import { stylus } from "@/flavors/ebru/components/scene/pointer";
import { encodeBoard, sheetItem } from "@/flavors/ebru/lib/marbling/board";
import { setPageHover } from "@/flavors/ebru/lib/marbling/hover";
import { request, takeRequest } from "@/flavors/ebru/lib/marbling/requests";
import { Color, Material, Texture, WebGLRenderTarget } from "three";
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

/** Runs frames until the bath is idle, or gives up. */
function runUntilIdle(
  world: ReturnType<typeof createBathWorld>,
  gl: Painter,
  max = 600
) {
  for (let i = 0; i < max; i++) {
    world.frame(800, 400, 1 / 30, gl);
    if (world.inspect().phase === "idle" && !settled.last) return i;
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
    // Three pairs, the divergence and the making; eight passes; the ops texture.
    expect(targets).toHaveBeenCalledTimes(8);
    expect(materials).toHaveBeenCalledTimes(8);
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

  it("restores the renderer's state after every frame", () => {
    const world = createBathWorld();
    const r = fakeRenderer();
    world.attach();
    world.frame(800, 400, 1 / 60, r.gl);
    expect(r.counts.render).toBeGreaterThan(0);
    expect(r.gl.autoClear).toBe(true);
    expect(r.alpha()).toBe(0.5);
    expect(r.clear.r).toBeCloseTo(0.2);
    expect(r.target()).toBeNull();
    world.dispose();
  });

  it("lays, lifts and makes the page's sheet, then settles so the clock sleeps", () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().phase).toBe("lay");
    expect(settled.last).toBe(true);
    expect(runUntilIdle(world, gl)).toBeGreaterThan(10);
    expect(world.inspect()).toMatchObject({ inBath: 0, phase: "idle" });
    // Still: no more passes are asked for.
    const calls = settled.calls;
    world.frame(800, 400, 1 / 30, gl);
    expect(settled.last).toBe(false);
    expect(settled.calls).toBe(calls + 1);
    world.dispose();
  });

  it("shows the making at half density, and the made sheet at full", () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    let sawRough = false;
    for (let i = 0; i < 600; i++) {
      world.frame(800, 400, 1 / 30, gl);
      const { phase, rough } = world.inspect();
      if (phase === "make" && rough) sawRough = true;
      if (phase !== "make" && phase !== "lay") expect(rough).toBe(false);
      if (phase === "idle" && !settled.last) break;
    }
    expect(sawRough).toBe(true);
    expect(world.inspect()).toMatchObject({ phase: "idle", rough: false });
    world.dispose();
  });

  it("finishes the making at once when the tier steps down, not by the wall clock", () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().phase).toBe("lay");
    sceneStore.setState({ tier: 1 });
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().phase).toBe("idle");
    expect(world.inspect().inBath).toBe(0);
    world.dispose();
  });

  it("follows the page's hover, not the store's", () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    runUntilIdle(world, gl);
    sceneStore.setState({ hovered: sheetItem(2) });
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().next).toBe(0);

    setPageHover(1);
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().next).toBe(1);
    expect(sceneStore.getState().active).toBe(sheetItem(1));
    runUntilIdle(world, gl);
    expect(world.inspect().inBath).toBe(1);

    setPageHover(-1);
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().next).toBe(0);
    world.dispose();
  });

  it("starts clean on a new page's board", () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    runUntilIdle(world, gl);
    sceneStore.setState({ board: encodeBoard(sources, 2) });
    expect(world.inspect()).toMatchObject({ inBath: -1, cached: 0 });
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().next).toBe(2);
    world.dispose();
  });

  it("lets the stylus stir the size only once the sheet is made, and stills again", () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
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

    runUntilIdle(world, gl);
    stylus.stroke = true;
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().energy).toBeGreaterThan(0);
    expect(settled.last).toBe(true);
    expect(runUntilIdle(world, gl)).toBeGreaterThan(0);
    expect(world.inspect().energy).toBe(0);
    world.dispose();
  });

  it("pulls the sheet again on request, and with motion off shows it made at once", () => {
    const world = createBathWorld();
    const { gl } = fakeRenderer();
    world.attach();
    runUntilIdle(world, gl);
    request("again");
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().phase).not.toBe("idle");

    document.documentElement.dataset.motion = "off";
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().phase).toBe("idle");
    world.dispose();
  });
});
