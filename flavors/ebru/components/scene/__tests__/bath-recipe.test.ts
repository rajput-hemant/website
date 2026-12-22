// @vitest-environment jsdom
import {
  createBathWorld,
  type Painter,
} from "@/flavors/ebru/components/scene/bath-world";
import { stylus } from "@/flavors/ebru/components/scene/pointer";
import { encodeBoard } from "@/flavors/ebru/lib/marbling/board";
import { recipeOf } from "@/flavors/ebru/lib/marbling/recipe";
import {
  recipeState,
  resetRecipe,
  setRecipe,
} from "@/flavors/ebru/lib/marbling/recipe-store";
import { request, takeRequest } from "@/flavors/ebru/lib/marbling/requests";
import { sheetFor } from "@/flavors/ebru/lib/marbling/sheet";
import { Color, WebGLRenderTarget } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sceneStore } from "@/lib/scene/store";

const settled = vi.hoisted(() => ({ last: true }));

vi.mock("@/lib/scene/clock", async (original) => ({
  ...(await original<typeof import("@/lib/scene/clock")>()),
  settle: (moving: boolean) => {
    settled.last = moving;
  },
}));

const alpha = {
  slug: "alpha",
  name: "Alpha",
  status: "maintained",
  year: 2024,
  stack: 4,
  featured: false,
};
const sources = [alpha];

const steps = recipeOf(sheetFor(alpha, 0, 2024));
const upTo = (kind: string) =>
  steps.find((step) => step.kind === kind)?.upTo ?? -1;

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  document.documentElement.dataset.motion = "on";
  sceneStore.setState({ tier: 2, board: encodeBoard(sources, 0) });
  resetRecipe();
});

afterEach(() => {
  vi.restoreAllMocks();
  sceneStore.setState({ board: null, hovered: null, active: null, tier: 0 });
  takeRequest();
  stylus.stroke = false;
  stylus.drop = false;
  resetRecipe();
  delete document.documentElement.dataset.motion;
});

function fakeRenderer(): Painter {
  let target: unknown = null;
  const clear = new Color();
  return {
    autoClear: true,
    clear: () => {},
    getClearAlpha: () => 1,
    getClearColor: (out: Color) => out.copy(clear),
    getRenderTarget: () =>
      target instanceof WebGLRenderTarget ? target : null,
    render: () => {},
    setClearColor: () => {},
    setRenderTarget: (next) => {
      target = next;
    },
  };
}

const turn = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

async function until(done: () => boolean, max = 300) {
  for (let i = 0; i < max && !done(); i++) await turn();
}

/** Frames until the bath is idle and its sheet drawn in full. */
async function settle(world: ReturnType<typeof createBathWorld>, gl: Painter) {
  if (!world.inspect().warm) {
    world.frame(800, 400, 1 / 30, gl);
    await until(() => world.inspect().warm);
  }
  for (let i = 0; i < 2000; i++) {
    world.frame(800, 400, 1 / 30, gl);
    if (world.inspect().phase === "idle" && !settled.last) break;
  }
  await until(() => !world.inspect().finishing);
}

describe("the bath and the recipe", () => {
  it("reads the sheet's steps in order: skim, ground, colours, comb, pull", () => {
    expect(steps.map((step) => step.kind)).toEqual([
      "skim",
      "ground",
      "colours",
      "comb",
      "pull",
    ]);
    const limits = steps.map((step) => step.upTo);
    expect(limits[0]).toBe(0);
    expect([...limits].sort((a, b) => a - b)).toEqual(limits);
    expect(upTo("ground")).toBeGreaterThan(0);
    expect(upTo("colours")).toBeGreaterThan(upTo("ground"));
  });

  it("holds the making at the reader's step, makes on from there, and goes back by pulling", async () => {
    const world = createBathWorld();
    const gl = fakeRenderer();
    world.attach();
    setRecipe({ limit: upTo("ground") });
    await settle(world, gl);
    expect(world.inspect()).toMatchObject({
      phase: "idle",
      madeTo: upTo("ground"),
    });
    expect(settled.last).toBe(false);

    // A step further: made on from the ground, not from a clean bath.
    setRecipe({ limit: upTo("comb") });
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().phase).toBe("make");
    await settle(world, gl);
    expect(world.inspect().madeTo).toBe(upTo("comb"));

    // A step back: the sheet is laid on and lifted, then made to the step.
    setRecipe({ limit: upTo("ground") });
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().phase).toBe("lay");
    await settle(world, gl);
    expect(world.inspect().madeTo).toBe(upTo("ground"));
    world.detach();
  });

  it("lets the reader take the bath: the recipe then waits until it is handed back", async () => {
    const world = createBathWorld();
    const gl = fakeRenderer();
    world.attach();
    setRecipe({ limit: upTo("colours") });
    await settle(world, gl);
    request("drop");
    world.frame(800, 400, 1 / 30, gl);
    expect(recipeState().taken).toBe(true);
    await settle(world, gl);

    setRecipe({ limit: upTo("comb") });
    world.frame(800, 400, 1 / 30, gl);
    expect(world.inspect().phase).toBe("idle");
    expect(world.inspect().madeTo).toBe(upTo("colours"));

    request("again");
    world.frame(800, 400, 1 / 30, gl);
    expect(recipeState().taken).toBe(false);
    await settle(world, gl);
    expect(world.inspect().madeTo).toBe(upTo("comb"));
    world.detach();
  });

  it("pulls the sheet: a flat copy is asked for once, and the size is left clean", async () => {
    const world = createBathWorld();
    const gl = fakeRenderer();
    world.attach();
    await settle(world, gl);
    expect(world.takeCapture()).toBe(false);
    request("pull");
    world.frame(800, 400, 1 / 30, gl);
    expect(world.takeCapture()).toBe(true);
    expect(world.takeCapture()).toBe(false);
    expect(world.inspect()).toMatchObject({ phase: "lay", pulling: true });
    await settle(world, gl);
    expect(world.inspect()).toMatchObject({
      phase: "idle",
      emptied: true,
      madeTo: 0,
    });
    expect(recipeState().empty).toBe(true);
    // A clean bath does not wake the clock.
    world.frame(800, 400, 1 / 30, gl);
    expect(settled.last).toBe(false);
    world.detach();
  });

  it("makes the whole sheet on a page without a recipe", async () => {
    const world = createBathWorld();
    const gl = fakeRenderer();
    world.attach();
    await settle(world, gl);
    expect(world.inspect().madeTo).toBe(upTo("comb"));
    world.detach();
  });
});
