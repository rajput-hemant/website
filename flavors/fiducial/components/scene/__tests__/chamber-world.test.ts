// @vitest-environment jsdom
import { createChamberWorld } from "@/flavors/fiducial/components/scene/chamber-world";
import { probe } from "@/flavors/fiducial/components/scene/pointer";
import { setPageHover } from "@/flavors/fiducial/lib/chamber/hover";
import { encodeBoard, eventItem } from "@/flavors/fiducial/lib/chamber/model";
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
  setPageHover(-1);
  probe.inside = false;
  probe.pressed = false;
  probe.travel = 0;
  delete document.documentElement.dataset.motion;
});

const meshes = (root: { children: unknown[] }) =>
  root.children.filter((c) => c instanceof Mesh);

describe("the chamber world", () => {
  it("attaches, detaches and attaches again, building from nothing each time", () => {
    const subscribe = vi.spyOn(sceneStore, "subscribe");
    const world = createChamberWorld();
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
        children: 3,
      });
      // Straight down the field, from in front of the glass.
      expect(camera.position.z).toBeGreaterThan(5);
      expect(camera.position.x).toBe(0);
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
    const world = createChamberWorld();
    sceneStore.setState({ board: encodeBoard(sources) });
    world.attach();
    world.frame(new PerspectiveCamera(), 1000, 500, 1 / 60);
    expect(meshes(world.root)).toHaveLength(3);
    const geometry = vi.spyOn(BufferGeometry.prototype, "dispose");
    const texture = vi.spyOn(DataTexture.prototype, "dispose");
    const material = vi.spyOn(ShaderMaterial.prototype, "dispose");
    world.detach();
    expect(geometry).toHaveBeenCalledTimes(3);
    expect(texture).toHaveBeenCalledTimes(1);
    expect(material).toHaveBeenCalledTimes(3);
  });

  it("builds again for the other plate shape", () => {
    const world = createChamberWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources) });
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    const wide = world.data()?.length ?? 0;
    world.frame(camera, 390, 488, 1 / 60);
    expect(world.data()?.length).not.toBe(wide);
    expect(meshes(world.root)).toHaveLength(3);
    world.detach();
  });

  it("bends the field under the pointer, then relaxes and lets the clock sleep", () => {
    const world = createChamberWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources) });
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    const rest = Float32Array.from(world.data() ?? []);
    probe.inside = true;
    probe.u = 0.45;
    probe.v = 0.5;
    probe.travel = 0.4;
    world.frame(camera, 1000, 500, 1 / 60);
    expect(world.inspect().gain).toBeGreaterThan(0.5);
    const bent = world.data() ?? new Float32Array();
    expect(bent.some((v, i) => Math.abs(v - (rest[i] ?? 0)) > 1e-3)).toBe(true);
    // The camera drifts against the pointer for the parallax.
    for (let i = 0; i < 10; i++) world.frame(camera, 1000, 500, 1 / 60);
    expect(camera.position.x).toBeGreaterThan(0);
    // The pointer leaves; everything goes back exactly as it was.
    probe.inside = false;
    for (let i = 0; i < 60 * 10 && world.inspect().energy > 0; i++) {
      world.frame(camera, 1000, 500, 1 / 20);
    }
    for (let i = 0; i < 60; i++) world.frame(camera, 1000, 500, 1 / 20);
    expect(world.inspect()).toMatchObject({
      energy: 0,
      gain: 0,
      camera: [0, 0],
    });
    expect(Array.from(world.data() ?? [])).toEqual(Array.from(rest));
    world.detach();
  });

  it("holds a button to loosen the field instead", () => {
    const world = createChamberWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources) });
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    probe.inside = true;
    probe.pressed = true;
    probe.travel = 0.4;
    world.frame(camera, 1000, 500, 1 / 60);
    expect(world.inspect().gain).toBeLessThan(0);
    world.detach();
  });

  it("follows the page's own choice, and the page's hover over it", () => {
    const world = createChamberWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources, 1) });
    world.attach();
    world.frame(camera, 1000, 500, 1 / 60);
    expect(sceneStore.getState().active).toBe(eventItem(1));
    // The shared scene hover is not the page's: it is ignored.
    sceneStore.setState({ hovered: eventItem(2) });
    world.frame(camera, 1000, 500, 1 / 60);
    expect(sceneStore.getState().active).toBe(eventItem(1));
    setPageHover(3);
    world.frame(camera, 1000, 500, 1 / 60);
    expect(sceneStore.getState().active).toBe(eventItem(3));
    setPageHover(-1);
    world.frame(camera, 1000, 500, 1 / 60);
    expect(sceneStore.getState().active).toBe(eventItem(1));
    world.detach();
  });
});
