// @vitest-environment jsdom
import { createHarmonographWorld } from "@/flavors/ringdown/components/scene/harmonograph-world";
import { probe } from "@/flavors/ringdown/components/scene/pointer";
import {
  encodeBoard,
  figureItem,
} from "@/flavors/ringdown/lib/harmonograph/board";
import { setDialFigure } from "@/flavors/ringdown/lib/harmonograph/dial";
import { figureFor } from "@/flavors/ringdown/lib/harmonograph/figure";
import { setPageHover } from "@/flavors/ringdown/lib/harmonograph/hover";
import {
  requestNudge,
  takeNudge,
} from "@/flavors/ringdown/lib/harmonograph/nudge";
import {
  penSeconds,
  posterRuns,
  resetPenClock,
} from "@/flavors/ringdown/lib/harmonograph/pen-clock";
import {
  drawnBobNow,
  onDrawnBob,
  period,
  setLean,
  setTuning,
} from "@/flavors/ringdown/lib/harmonograph/pendulum";
import { setScrub } from "@/flavors/ringdown/lib/harmonograph/scrub";
import { BufferGeometry, Material, Object3D, PerspectiveCamera } from "three";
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
});

afterEach(() => {
  vi.restoreAllMocks();
  sceneStore.setState({
    board: null,
    hovered: null,
    active: null,
    route: "home",
  });
  setTuning(null);
  setPageHover(-1);
  setDialFigure(null);
  setScrub(null);
  probe.pending = null;
  takeNudge();
  resetPenClock();
  delete document.documentElement.dataset.motion;
});

/** What each mesh under `root` holds on the GPU: its geometry and material. */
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

/** Runs frames until the world settles, or gives up after `seconds`. */
function run(
  world: ReturnType<typeof createHarmonographWorld>,
  camera: PerspectiveCamera,
  seconds: number
) {
  for (let i = 0; i < seconds * 20; i++) {
    world.frame(camera, 1000, 500, 1 / 20);
    if (!settled.last) return i;
  }
  return -1;
}

describe("the harmonograph world", () => {
  it("attaches, detaches and attaches again, building from nothing each time", () => {
    const subscribe = vi.spyOn(sceneStore, "subscribe");
    const world = createHarmonographWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources) });

    // StrictMode: mount, clean up, mount again.
    for (let pass = 1; pass <= 2; pass++) {
      world.attach();
      world.attach();
      expect(subscribe).toHaveBeenCalledTimes(pass);
      world.frame(camera, 1000, 500, 1 / 60);
      expect(world.inspect()).toMatchObject({ built: true, attached: true });
      // The instrument in one mesh, the About pendulum in another (hidden
      // here), and the card that carries the ink.
      expect(world.inspect().children).toBe(3);
      // Looking down at the table from in front and above.
      expect(camera.position.y).toBeGreaterThan(1);
      expect(camera.position.z).toBeGreaterThan(1);
      world.detach();
      expect(world.inspect()).toMatchObject({
        built: false,
        attached: false,
        children: 0,
      });
    }

    // Detached, nothing reaches it: a frame builds nothing.
    world.frame(camera, 1000, 500, 1 / 60);
    expect(world.inspect().built).toBe(false);
    world.dispose();
  });

  it("frees every geometry and program it made when it detaches", () => {
    const world = createHarmonographWorld();
    sceneStore.setState({ board: encodeBoard(sources) });
    world.attach();
    world.frame(new PerspectiveCamera(), 1000, 500, 1 / 60);
    const made = meshesIn(world.root);
    const materials = new Set(made.map((m) => m.material));
    // One instrument, two ribbons of ink and the pendulum: three draws at
    // most on a page, as the pendulum is drawn only where the rest is not.
    expect(made).toHaveLength(4);
    const geometry = vi.spyOn(BufferGeometry.prototype, "dispose");
    const material = vi.spyOn(Material.prototype, "dispose");
    world.detach();
    expect(geometry).toHaveBeenCalledTimes(made.length);
    expect(material).toHaveBeenCalledTimes(materials.size);
    expect(meshesIn(world.root)).toHaveLength(0);
  });

  it("draws the figure as the pendulums swing down, then lets the clock sleep", () => {
    const world = createHarmonographWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources, 1) });
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    expect(world.inspect().shown).toBe(1);
    expect(world.inspect().drawing).toBe(true);
    const ink = world.ink();
    expect(ink?.length).toBeGreaterThan(1000);
    for (let i = 0; i < 40; i++) world.frame(camera, 1000, 500, 1 / 20);
    const head = world.inspect().head;
    expect(head).toBeGreaterThan(0);
    expect(settled.last).toBe(true);
    expect(run(world, camera, 120)).toBeGreaterThan(0);
    expect(world.inspect()).toMatchObject({ drawing: false, fade: 0 });
    expect(world.inspect().head).toBeGreaterThan(head);
    world.detach();
  });

  it("draws within DRAW_MAX by the wall clock, and finishes at once when frames stay slow", () => {
    const world = createHarmonographWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources, 0) });
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    expect(world.inspect().drawing).toBe(true);
    // Steady frames: done by DRAW_MAX (8 s), however long the figure.
    for (let i = 0; i < 8.1 * 60; i++) world.frame(camera, 1000, 500, 1 / 60);
    expect(world.inspect().drawing).toBe(false);
    world.detach();

    // Frames of a fifth of a second: the pen does not hold eight of them.
    const slow = createHarmonographWorld();
    slow.attach();
    slow.frame(camera, 1000, 500, 1 / 60);
    expect(slow.inspect().drawing).toBe(true);
    for (let i = 0; i < 8; i++) slow.frame(camera, 1000, 500, 0.2);
    expect(slow.inspect().drawing).toBe(false);
    slow.detach();
  });

  it("follows the page's own figure, and the page's hover over it", () => {
    const world = createHarmonographWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources, 1) });
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    expect(sceneStore.getState().active).toBe(figureItem(1));
    // The shared scene hover is not the page's: it is ignored.
    sceneStore.setState({ hovered: figureItem(2) });
    world.frame(camera, 1000, 500, 1 / 60);
    expect(sceneStore.getState().active).toBe(figureItem(1));
    setPageHover(2);
    world.frame(camera, 1000, 500, 1 / 60);
    expect(sceneStore.getState().active).toBe(figureItem(2));
    expect(world.inspect().shown).toBe(2);
    setPageHover(-1);
    world.frame(camera, 1000, 500, 1 / 60);
    expect(sceneStore.getState().active).toBe(figureItem(1));
    world.detach();
  });

  it("takes a push from the page, draws its figure over, and settles again", () => {
    const world = createHarmonographWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources, 0) });
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    expect(run(world, camera, 120)).toBeGreaterThan(0);
    requestNudge([0.4, -0.2]);
    world.frame(camera, 1000, 500, 1 / 60);
    expect(world.inspect()).toMatchObject({ pushed: true, drawing: true });
    expect(settled.last).toBe(true);
    expect(run(world, camera, 120)).toBeGreaterThan(0);
    expect(world.inspect().pushHead).toBeGreaterThan(0);
    // A new figure on the table clears the push.
    setPageHover(2);
    world.frame(camera, 1000, 500, 1 / 60);
    expect(world.inspect().pushed).toBe(false);
    world.detach();
  });

  it("takes a push from the pointer", () => {
    const world = createHarmonographWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources, 0) });
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    probe.pending = [0.3, 0.3];
    world.frame(camera, 1000, 500, 1 / 60);
    expect(world.inspect().pushed).toBe(true);
    expect(probe.pending).toBeNull();
    world.detach();
  });

  it("draws the dials' figure over the page's, and gives it back", () => {
    const world = createHarmonographWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources, 0) });
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    expect(world.inspect().shown).toBe(0);
    const [, second] = sources;
    if (!second) throw new Error("no source");
    const dial = { ...figureFor(second, 1, 2024), index: -1 };
    setDialFigure(dial);
    world.frame(camera, 1000, 500, 1 / 60);
    // Dial figures are keyed below -2, apart from every plate.
    expect(world.inspect().shown).toBeLessThan(-2);
    expect(world.inspect().drawing).toBe(true);
    // The page's hover still outranks the dials.
    setPageHover(2);
    world.frame(camera, 1000, 500, 1 / 60);
    expect(world.inspect().shown).toBe(2);
    setPageHover(-1);
    setDialFigure(null);
    world.frame(camera, 1000, 500, 1 / 60);
    expect(world.inspect().shown).toBe(0);
    world.detach();
  });

  it("holds the pen where the reader is while a scrub is set", () => {
    const world = createHarmonographWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources, 0) });
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    setScrub(0.25);
    expect(run(world, camera, 30)).toBeGreaterThan(-1);
    const quarter = world.inspect().head;
    setScrub(0.75);
    run(world, camera, 30);
    expect(world.inspect().head).toBeGreaterThan(quarter);
    setScrub(0.1);
    run(world, camera, 30);
    expect(world.inspect().head).toBeLessThan(quarter);
    world.detach();
  });

  it("picks the page's drawing up where the poster has got to, and hands it back", () => {
    const world = createHarmonographWorld();
    const camera = new PerspectiveCamera();
    const board = encodeBoard(sources, 0);
    sceneStore.setState({ board });
    // The poster has been drawing for three seconds.
    posterRuns(board, 3);
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    expect(world.inspect().head).toBeGreaterThan(0);
    expect(world.inspect().swings).toBeGreaterThan(4);
    for (let i = 0; i < 10; i++) world.frame(camera, 1000, 500, 1 / 20);
    // The scene holds the clock now: a step-down hands the poster its time.
    expect(penSeconds(board)).toBeGreaterThan(3.4);
    // A plate pointed at ends the page's drawing: the poster shows it whole.
    setPageHover(1);
    world.frame(camera, 1000, 500, 1 / 60);
    expect(penSeconds(board)).toBeNull();
    world.detach();
  });

  it("draws the About pendulum in place of the instrument, swings it at its period and rests", () => {
    const world = createHarmonographWorld();
    const camera = new PerspectiveCamera();
    const visible = () => world.root.children.filter((o) => o.visible).length;
    sceneStore.setState({ board: null, route: "about" });
    setTuning({ bob: 0.4, period: period(0.5), swing: 0, held: false });
    world.attach();
    world.frame(camera, 400, 600, 1 / 60);
    expect(world.inspect().about).toBe(true);
    // The pendulum alone: one mesh, one draw.
    expect(visible()).toBe(1);
    // The bob hangs where the page set it, in rem below the pivot.
    expect(world.inspect().bob).toBeCloseTo(0.4 * (600 / 16 - 2), 5);
    // Nothing moves until it is retuned: the clock may sleep.
    expect(settled.last).toBe(false);
    expect(sceneStore.getState().active).toBeNull();

    // A retuning lowers the bob and swings it for four periods, then rests.
    const T = period(0.8);
    setTuning({ bob: 0.7, period: T, swing: 1, held: false });
    world.frame(camera, 400, 600, 1 / 20);
    expect(world.inspect().swinging).toBe(true);
    let frames = 0;
    while (settled.last && frames < 400) {
      world.frame(camera, 400, 600, 1 / 20);
      frames++;
    }
    expect(settled.last).toBe(false);
    expect(frames * (1 / 20)).toBeGreaterThan(T * 3.5);
    expect(world.inspect().swinging).toBe(false);
    expect(world.inspect().bob).toBeCloseTo(0.7 * (600 / 16 - 2), 5);

    // A press on the stage there is no push, and none is kept for later.
    probe.pending = [0.3, 0.3];
    world.frame(camera, 400, 600, 1 / 20);
    expect(probe.pending).toBeNull();

    // Back on another page, the instrument again.
    sceneStore.setState({ route: "home", board: encodeBoard(sources) });
    world.frame(camera, 1000, 500, 1 / 20);
    expect(world.inspect().about).toBe(false);
    expect(visible()).toBe(2);
    expect(world.inspect().pushed).toBe(false);
    world.detach();
  });

  it("turns the pendulum's view after the pointer, eases back and rests", () => {
    const world = createHarmonographWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: null, route: "about" });
    setTuning({ bob: 0.5, period: period(0.6), swing: 0, held: false });
    world.attach();
    world.frame(camera, 400, 600, 1 / 60);
    expect(settled.last).toBe(false);
    const square = camera.position.x;
    // The pointer at the stage's right edge: the eye moves right, a few
    // degrees, and stops there.
    setLean(1);
    let frames = 0;
    do {
      world.frame(camera, 400, 600, 1 / 20);
      frames++;
    } while (settled.last && frames < 200);
    expect(settled.last).toBe(false);
    expect(camera.position.x).toBeGreaterThan(square);
    // Away again: back to square, then at rest.
    setLean(0);
    frames = 0;
    do {
      world.frame(camera, 400, 600, 1 / 20);
      frames++;
    } while (settled.last && frames < 200);
    expect(settled.last).toBe(false);
    expect(camera.position.x).toBeCloseTo(square, 3);
    // With motion off the view never turns.
    document.documentElement.dataset.motion = "off";
    setLean(-1);
    world.frame(camera, 400, 600, 1 / 20);
    expect(settled.last).toBe(false);
    expect(camera.position.x).toBeCloseTo(square, 3);
    setLean(0);
    world.detach();
  });

  it("tells the page where it draws the bob, so the focus ring rides the swing", () => {
    const world = createHarmonographWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: null, route: "about" });
    setTuning({ bob: 0.5, period: period(0.6), swing: 0, held: false });
    world.attach();
    world.frame(camera, 400, 600, 1 / 60);
    const rest = drawnBobNow();
    expect(rest).not.toBeNull();
    const restX = rest?.x ?? NaN;
    const restY = rest?.y ?? NaN;
    // At rest the bob hangs under the pivot (seen from a little to the
    // right, so within a few pixels), about where the page puts it.
    expect(Math.abs(restX)).toBeLessThan(8);
    expect(restY).toBeGreaterThan(0.5 * (600 - 32) * 0.8);
    expect(restY).toBeLessThan(0.5 * (600 - 32) * 1.2);
    expect(Math.abs(rest?.lean ?? NaN)).toBeLessThan(1);

    // Through a swing it moves off to the side and leans with the rod,
    // and every frame drawn tells the page; it comes back at rest.
    let calls = 0;
    const off = onDrawnBob(() => calls++);
    setTuning({ bob: 0.5, period: period(0.6), swing: 1, held: false });
    let widest = 0;
    let leanAtWidest = 0;
    for (let i = 0; i < 12; i++) {
      world.frame(camera, 400, 600, 1 / 60);
      const b = drawnBobNow();
      if (b && Math.abs(b.x - restX) > Math.abs(widest)) {
        widest = b.x - restX;
        leanAtWidest = b.lean;
      }
    }
    expect(Math.abs(widest)).toBeGreaterThan(10);
    // The bob out to the right means the rod is turned anticlockwise.
    expect(Math.sign(leanAtWidest)).toBe(-Math.sign(widest));
    expect(calls).toBeGreaterThan(6);
    while (settled.last) world.frame(camera, 400, 600, 1 / 20);
    world.frame(camera, 400, 600, 1 / 20);
    expect(drawnBobNow()?.x ?? NaN).toBeCloseTo(restX, 0);
    off();
    world.detach();
  });
});
