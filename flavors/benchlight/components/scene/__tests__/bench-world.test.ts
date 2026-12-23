// @vitest-environment jsdom
import {
  createBenchWorld,
  type Painter,
} from "@/flavors/benchlight/components/scene/bench-world";
import { lamp } from "@/flavors/benchlight/components/scene/pointer";
import { BEND_START, setBent } from "@/flavors/benchlight/lib/neon/bend";
import { encodeBoard, signItem } from "@/flavors/benchlight/lib/neon/board";
import { setPageHover } from "@/flavors/benchlight/lib/neon/hover";
import { setPower } from "@/flavors/benchlight/lib/neon/power";
import type { SignSource } from "@/flavors/benchlight/lib/neon/sign";
import {
  BufferGeometry,
  Material,
  PerspectiveCamera,
  Texture,
  WebGLRenderTarget,
} from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sceneStore } from "@/lib/scene/store";

const settled = vi.hoisted(() => ({ last: true, calls: 0, kicks: 0 }));

vi.mock("@/lib/scene/clock", async (original) => ({
  ...(await original<typeof import("@/lib/scene/clock")>()),
  settle: (moving: boolean) => {
    settled.last = moving;
    settled.calls++;
  },
  kick: () => {
    settled.kicks++;
  },
}));

const sources: SignSource[] = [
  { slug: "alpha", name: "Alpha", status: "active", stack: 4, featured: true },
  {
    slug: "beta",
    name: "Beta",
    status: "maintained",
    stack: 2,
    featured: false,
  },
  { slug: "gamma", name: "Gamma", status: "wip", stack: 6, featured: false },
];

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  document.documentElement.dataset.motion = "on";
  document.documentElement.dataset.theme = "light";
  sceneStore.setState({ tier: 2, board: encodeBoard(sources, 0) });
  settled.calls = 0;
  settled.kicks = 0;
  settled.last = true;
});

afterEach(() => {
  vi.restoreAllMocks();
  sceneStore.setState({ board: null, hovered: null, active: null, tier: 0 });
  setPageHover(-1);
  setPower("auto");
  setBent(BEND_START);
  lamp.inside = false;
  delete document.documentElement.dataset.motion;
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.bnBench;
});

/** A renderer that only counts what it is asked to do. */
function fakeRenderer(lostContext = false) {
  const counts = { render: 0, compile: 0, init: 0, targets: 0 };
  const gl: Painter = {
    getRenderTarget: () => null,
    setRenderTarget: () => {
      counts.targets++;
    },
    render: () => {
      counts.render++;
    },
    compileAsync: (scene) => {
      counts.compile++;
      return Promise.resolve(scene);
    },
    initTexture: () => {
      counts.init++;
    },
    getContext: () => fakeGl(lostContext),
  };
  return { gl, counts };
}

/** jsdom has no WebGL: a context whose only answer is whether it was lost. */
const fakeGl = (lostContext: boolean) => ({
  isContextLost: () => lostContext,
});

const camera = () => {
  const c = new PerspectiveCamera(28, 2, 0.1, 100);
  c.position.set(0, -4, 10);
  return c;
};

const turn = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

async function until(done: () => boolean, max = 200) {
  for (let i = 0; i < max && !done(); i++) await turn();
}

async function warm(
  world: ReturnType<typeof createBenchWorld>,
  gl: Painter,
  eye = camera()
) {
  world.frame(800, 400, 1 / 60, gl, eye);
  await until(() => world.inspect().warm);
  expect(world.inspect().warm).toBe(true);
  return eye;
}

/** Frames until the world says it is still, or gives up. */
function runUntilStill(
  world: ReturnType<typeof createBenchWorld>,
  gl: Painter,
  eye: PerspectiveCamera,
  max = 600
) {
  for (let i = 0; i < max; i++) {
    world.frame(800, 400, 1 / 30, gl, eye);
    if (!settled.last) return i;
  }
  return -1;
}

describe("the bench world", () => {
  it("builds only while attached, frees everything on detach, and builds again", async () => {
    const world = createBenchWorld();
    const { gl } = fakeRenderer();
    world.frame(800, 400, 1 / 60, gl, camera());
    expect(world.inspect().built).toBe(false);

    world.attach();
    await warm(world, gl);
    expect(world.inspect().built).toBe(true);
    expect(world.inspect().vertices).toBeGreaterThan(0);
    expect(document.documentElement.dataset.bnBench).toBe("");

    const materials = vi.spyOn(Material.prototype, "dispose");
    const textures = vi.spyOn(Texture.prototype, "dispose");
    const geometries = vi.spyOn(BufferGeometry.prototype, "dispose");
    const targets = vi.spyOn(WebGLRenderTarget.prototype, "dispose");
    world.detach();
    expect(world.inspect()).toMatchObject({
      attached: false,
      built: false,
      warm: false,
      vertices: 0,
    });
    // The bench and the tube (the halo is theirs); the paper and the light map; the sign's geometry.
    expect(materials.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(textures.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(geometries.mock.calls.length).toBeGreaterThanOrEqual(1);
    expect(targets).toHaveBeenCalled();
    expect(document.documentElement.dataset.bnBench).toBeUndefined();
    expect(world.root.visible).toBe(false);

    // Detached, frames do nothing.
    world.frame(800, 400, 1 / 60, gl, camera());
    expect(world.inspect().built).toBe(false);

    world.attach();
    await warm(world, gl);
    expect(world.inspect().built).toBe(true);
    world.detach();
  });

  it("holds the bench hidden until its shaders and textures are warm", async () => {
    const world = createBenchWorld();
    const { gl, counts } = fakeRenderer();
    world.attach();
    world.frame(800, 400, 1 / 60, gl, camera());
    expect(world.root.visible).toBe(false);
    expect(document.documentElement.dataset.bnBench).toBeUndefined();
    // The clock sleeps through the warm-up: nothing is drawn each frame.
    expect(settled.last).toBe(false);
    await until(() => world.inspect().warm);
    expect(counts.compile).toBe(1);
    expect(counts.init).toBe(2);
    expect(counts.render).toBe(1);
    expect(world.root.visible).toBe(true);
    world.detach();
  });

  it("does nothing on a lost context", async () => {
    const world = createBenchWorld();
    const { gl } = fakeRenderer(true);
    world.attach();
    world.frame(800, 400, 1 / 60, gl, camera());
    await turn();
    expect(world.inspect()).toMatchObject({ built: false, frames: 0 });
    world.detach();
  });

  it("leaves the page's sign cold by day, and settles: no idle frames", async () => {
    const world = createBenchWorld();
    const { gl } = fakeRenderer();
    world.attach();
    const eye = await warm(world, gl);
    expect(runUntilStill(world, gl, eye)).toBeGreaterThanOrEqual(0);
    expect(world.inspect()).toMatchObject({
      phase: "cold",
      shown: 0,
      levelA: 0,
    });
    expect(sceneStore.getState().active).toBe(signItem(0));
    world.detach();
  });

  it("lays the page's sign lit by night, as its poster drew it", async () => {
    document.documentElement.dataset.theme = "dark";
    const world = createBenchWorld();
    const { gl } = fakeRenderer();
    world.attach();
    const eye = await warm(world, gl);
    world.frame(800, 400, 1 / 60, gl, eye);
    expect(world.inspect()).toMatchObject({ phase: "lit", levelA: 1 });
    expect(runUntilStill(world, gl, eye)).toBeGreaterThanOrEqual(0);
    world.detach();
  });

  it("strikes with a flicker when switched on, then holds lit and stops drawing", async () => {
    document.documentElement.dataset.theme = "dark";
    const world = createBenchWorld();
    const { gl } = fakeRenderer();
    world.attach();
    const eye = await warm(world, gl);
    setPower("off");
    runUntilStill(world, gl, eye);
    expect(world.inspect().phase).toBe("cold");
    setPower("on");
    const levels: number[] = [];
    for (let i = 0; i < 40; i++) {
      world.frame(800, 400, 1 / 120, gl, eye);
      levels.push(world.inspect().levelA);
    }
    expect(world.inspect().phase).toBe("striking");
    // The stutter: it comes on and goes out again before it holds.
    const rises = levels.filter(
      (l, i) => i > 0 && l > 0 && (levels[i - 1] ?? 0) === 0
    ).length;
    expect(rises).toBeGreaterThanOrEqual(2);
    expect(runUntilStill(world, gl, eye)).toBeGreaterThanOrEqual(0);
    expect(world.inspect()).toMatchObject({ phase: "lit", levelA: 1 });
    world.detach();
  });

  it("warms up the sign the page points at, and changes the glass", async () => {
    const world = createBenchWorld();
    const { gl } = fakeRenderer();
    world.attach();
    const eye = await warm(world, gl);
    runUntilStill(world, gl, eye);
    const swaps = world.inspect().swaps;

    setPageHover(2);
    world.frame(800, 400, 1 / 60, gl, eye);
    expect(world.inspect().shown).toBe(2);
    expect(world.inspect().swaps).toBe(swaps + 1);
    expect(sceneStore.getState().active).toBe(signItem(2));
    expect(runUntilStill(world, gl, eye)).toBeGreaterThanOrEqual(0);
    expect(world.inspect().phase).toBe("lit");

    // Pointing away: it goes out, and the page's own sign comes back.
    setPageHover(-1);
    expect(runUntilStill(world, gl, eye)).toBeGreaterThanOrEqual(0);
    expect(world.inspect()).toMatchObject({ shown: 0, phase: "cold" });
    world.detach();
  });

  it("throws the switch: on lights the sign by day, off keeps it out by night", async () => {
    const world = createBenchWorld();
    const { gl } = fakeRenderer();
    world.attach();
    const eye = await warm(world, gl);
    setPower("on");
    runUntilStill(world, gl, eye);
    expect(world.inspect().phase).toBe("lit");
    document.documentElement.dataset.theme = "dark";
    setPower("off");
    runUntilStill(world, gl, eye);
    expect(world.inspect().phase).toBe("cold");
    world.detach();
  });

  it("finishes a strike at once when the monitor steps the tier down", async () => {
    document.documentElement.dataset.theme = "dark";
    const world = createBenchWorld();
    const { gl } = fakeRenderer();
    world.attach();
    const eye = await warm(world, gl);
    setPower("off");
    runUntilStill(world, gl, eye);
    setPower("on");
    world.frame(800, 400, 1 / 60, gl, eye);
    expect(world.inspect().phase).toBe("striking");
    sceneStore.setState({ tier: 1 });
    world.frame(800, 400, 1 / 60, gl, eye);
    expect(world.inspect().phase).toBe("lit");
    world.detach();
  });

  it("strikes at once with motion off", async () => {
    document.documentElement.dataset.theme = "dark";
    document.documentElement.dataset.motion = "off";
    const world = createBenchWorld();
    const { gl } = fakeRenderer();
    world.attach();
    const eye = await warm(world, gl);
    world.frame(800, 400, 1 / 60, gl, eye);
    expect(world.inspect().phase).toBe("lit");
    world.detach();
  });

  it("brings the hand lamp in and out, then settles", async () => {
    const world = createBenchWorld();
    const { gl } = fakeRenderer();
    world.attach();
    const eye = await warm(world, gl);
    runUntilStill(world, gl, eye);
    lamp.inside = true;
    lamp.x = 0.2;
    lamp.y = -0.1;
    world.frame(800, 400, 1 / 60, gl, eye);
    expect(settled.last).toBe(true);
    expect(runUntilStill(world, gl, eye)).toBeGreaterThanOrEqual(0);
    expect(world.inspect().lamp).toBe(1);
    lamp.inside = false;
    expect(runUntilStill(world, gl, eye)).toBeGreaterThanOrEqual(0);
    expect(world.inspect().lamp).toBe(0);
    world.detach();
  });

  it("reads a new page's board and caches each sign once", async () => {
    const world = createBenchWorld();
    const { gl } = fakeRenderer();
    world.attach();
    const eye = await warm(world, gl);
    sceneStore.setState({ board: encodeBoard(sources, 1) });
    runUntilStill(world, gl, eye);
    expect(world.inspect().shown).toBe(1);
    sceneStore.setState({ board: encodeBoard(sources.slice(0, 1), -1) });
    runUntilStill(world, gl, eye);
    expect(world.inspect().shown).toBeLessThanOrEqual(0);
    world.detach();
    expect(world.inspect().cached).toBe(0);
  });

  it("on a bending bench, feeds the glass in, eases, settles, and lights only a whole sign", async () => {
    document.documentElement.dataset.theme = "dark";
    sceneStore.setState({ board: encodeBoard(sources, 0, 0, true) });
    const world = createBenchWorld();
    const { gl } = fakeRenderer();
    world.attach();
    const eye = await warm(world, gl);
    runUntilStill(world, gl, eye);
    // By night, but half bent: cold.
    expect(world.inspect().phase).toBe("cold");
    expect(world.inspect().bend).toBeCloseTo(BEND_START);
    setBent(0.8);
    world.frame(800, 400, 1 / 60, gl, eye);
    expect(settled.last).toBe(true);
    expect(world.inspect().bend).toBeLessThan(0.8);
    expect(runUntilStill(world, gl, eye)).toBeGreaterThanOrEqual(0);
    expect(world.inspect().bend).toBe(0.8);
    setBent(1);
    runUntilStill(world, gl, eye);
    expect(world.inspect().phase).toBe("lit");
    world.detach();
  });

  it("opens a phone's bench on the board's phone sign", async () => {
    const media = vi.fn(() => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    vi.stubGlobal("matchMedia", media);
    sceneStore.setState({ board: encodeBoard(sources, 0, 2) });
    const world = createBenchWorld();
    const { gl } = fakeRenderer();
    world.attach();
    const eye = await warm(world, gl);
    runUntilStill(world, gl, eye);
    expect(world.inspect().shown).toBe(2);
    world.detach();
    vi.unstubAllGlobals();
  });
});
