import {
  choose,
  publishSky,
  skyStore,
} from "@/flavors/almanac/lib/scene/sky-store";
import { BufferGeometry, Object3D, PerspectiveCamera, Points } from "three";
import { afterEach, describe, expect, test, vi } from "vitest";

import { sceneStore } from "@/lib/scene/store";

import { createSkyWorld, FIELD_PER_TIER } from "../sky-world";

const theme = vi.hoisted(() => ({ watching: 0 }));

vi.mock("@/lib/scene/colors", () => ({
  tokenColor: (_token: string, fallback = "#000000") => fallback,
  watchTheme: () => {
    theme.watching++;
    return () => {
      theme.watching--;
    };
  },
}));

const catalogue = [
  {
    slug: "orrery",
    name: "Orrery",
    stack: ["TypeScript", "WebGL"],
    status: "active",
    year: 2024,
  },
  { slug: "ledger", name: "Ledger", stack: [], status: "odd", year: "n/a" },
];

const isPoints = (c: Object3D): c is Points<BufferGeometry> =>
  c instanceof Points;
const pointsOf = (world: ReturnType<typeof createSkyWorld>) =>
  world.root.children.find(isPoints);

afterEach(() => {
  choose(null);
  sceneStore.setState({ route: "home", board: "", hovered: null, tier: 2 });
});

describe("the live sky", () => {
  test("subscribes on attach and lets go on detach (StrictMode remount)", () => {
    publishSky(catalogue);
    sceneStore.setState({ route: "project", board: "con:orrery" });
    const world = createSkyWorld();

    // Mount, unmount, mount again: what StrictMode does in development.
    let detach = world.attach();
    expect(theme.watching).toBe(1);
    detach();
    world.dispose();
    expect(theme.watching).toBe(0);
    expect(pointsOf(world)).toBeUndefined();

    detach = world.attach();
    expect(theme.watching).toBe(1);
    expect(pointsOf(world)).toBeDefined();
    expect(world.selected).toBe(0);

    choose("ledger");
    expect(world.selected).toBe(1);

    detach();
    choose("orrery");
    // Detached: the store moves on without it.
    expect(world.selected).toBe(1);
    world.dispose();
    expect(theme.watching).toBe(0);
  });

  test("a slew runs to rest, then the clock may sleep", () => {
    publishSky(catalogue);
    sceneStore.setState({ route: "home", board: "con:orrery" });
    const world = createSkyWorld();
    const detach = world.attach();
    const camera = new PerspectiveCamera();
    let frames = 0;
    // On arrival the figure draws itself in, then the sky rests.
    while (world.frame(camera, 1200, 900, 1, 1 / 60) && frames < 600) frames++;
    expect(frames).toBeLessThan(120);
    expect(world.frame(camera, 1200, 900, 1, 1 / 60)).toBe(false);

    choose("ledger");
    frames = 0;
    while (world.frame(camera, 390, 700, 2, 1 / 60) && frames < 600) frames++;
    expect(frames).toBeGreaterThan(20);
    expect(frames).toBeLessThan(600);
    expect(world.drawn).toBe(1);
    expect(Number.isFinite(camera.fov)).toBe(true);
    detach();
    world.dispose();
  });

  test("follows tier changes by drawing a prefix of the field", () => {
    const sky = publishSky(catalogue);
    const world = createSkyWorld();
    const detach = world.attach();
    const figures = sky.constellations.reduce((n, c) => n + c.stars.length, 0);
    sceneStore.setState({ tier: 1 });
    expect(pointsOf(world)?.geometry.drawRange.count).toBe(
      figures + FIELD_PER_TIER[1]
    );
    sceneStore.setState({ tier: 2 });
    expect(pointsOf(world)?.geometry.drawRange.count).toBe(
      figures + Math.min(FIELD_PER_TIER[2], sky.field.length)
    );
    detach();
    world.dispose();
  });

  test("an empty catalogue still draws a field and aims at the void", () => {
    publishSky([]);
    expect(skyStore.getState().sky?.constellations).toEqual([]);
    const world = createSkyWorld();
    const detach = world.attach();
    expect(world.selected).toBe(-9);
    expect(world.frame(new PerspectiveCamera(), 800, 600, 1, 1 / 60)).toBe(
      false
    );
    detach();
    world.dispose();
  });
});
