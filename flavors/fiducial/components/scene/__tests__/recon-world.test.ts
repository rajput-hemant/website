// @vitest-environment jsdom
import { probe } from "@/flavors/fiducial/components/scene/pointer";
import { createReconWorld } from "@/flavors/fiducial/components/scene/recon-world";
import { encodeBoard } from "@/flavors/fiducial/lib/chamber/model";
import {
  ORBIT_YAW,
  reconLive,
  setReconLive,
} from "@/flavors/fiducial/lib/chamber/recon-live";
import { BufferGeometry, PerspectiveCamera, ShaderMaterial } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sceneStore } from "@/lib/scene/store";

const sources = [
  {
    slug: "alpha",
    name: "Alpha",
    status: "active",
    year: 2024,
    stack: 7,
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
];

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  document.documentElement.dataset.motion = "on";
  document.body.innerHTML = `<div data-fd-recon-slot='{"1":"track-1","2":"tools","beam":"beam","V+":"vee","V-":"vee"}'>
    <span data-recon-tip="track-1"></span><span data-recon-tip="track-2"></span>
  </div>`;
});

afterEach(() => {
  vi.restoreAllMocks();
  sceneStore.setState({ board: null });
  setReconLive({ yaw: 0, pitch: 0, lit: "" });
  document.body.innerHTML = "";
  delete document.documentElement.dataset.motion;
});

describe("the reconstruction world", () => {
  it("builds the page's event, orbits it and frees everything on detach", () => {
    const world = createReconWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources, 0, "recon") });
    for (let pass = 1; pass <= 2; pass++) {
      world.attach();
      world.frame(camera, 1000, 640, 1 / 60);
      expect(world.inspect().built).toBe(true);
      // Six prongs (seven tools) and the two legs of a V.
      expect(world.inspect().tracks).toBe(8);

      setReconLive({ yaw: ORBIT_YAW, lit: "tools" });
      for (let i = 0; i < 240; i++) world.frame(camera, 1000, 640, 1 / 60);
      expect(world.inspect().yaw).toBeCloseTo(ORBIT_YAW, 4);
      expect(world.inspect().lit).toBe("tools");
      expect(reconLive.yaw).toBe(ORBIT_YAW);

      // Labels follow the tracks, and the lit one is marked.
      const tips = document.querySelectorAll<HTMLElement>("[data-recon-tip]");
      expect(tips[0]?.style.transform).toMatch(/^translate\(/);
      expect(tips[1]?.hasAttribute("data-on")).toBe(true);
      expect(tips[0]?.hasAttribute("data-on")).toBe(false);

      const geometry = vi.spyOn(BufferGeometry.prototype, "dispose");
      const material = vi.spyOn(ShaderMaterial.prototype, "dispose");
      world.detach();
      expect(world.inspect().built).toBe(false);
      expect(geometry).toHaveBeenCalled();
      expect(material).toHaveBeenCalledTimes(3);
      geometry.mockRestore();
      material.mockRestore();
      setReconLive({ yaw: 0, lit: "" });
    }
  });

  it("matches the poster at rest: the vertex lands where the drawing puts it", () => {
    const world = createReconWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources, 1, "recon") });
    world.attach();
    world.frame(camera, 1000, 640, 1 / 60);
    expect(world.inspect().yaw).toBe(0);
    expect(world.inspect().tracks).toBe(2);
    world.detach();
  });

  it("bends the field under a resting finger, and relaxes exactly to rest", () => {
    const world = createReconWorld();
    const camera = new PerspectiveCamera();
    sceneStore.setState({ board: encodeBoard(sources, 0, "recon") });
    world.attach();
    world.frame(camera, 1000, 640, 1 / 60);
    probe.u = 0.4;
    probe.v = 0.5;
    probe.inside = true;
    probe.held = true;
    try {
      for (let i = 0; i < 90; i++) world.frame(camera, 1000, 640, 1 / 30);
      // Held for three seconds: well bent, and still while it stays.
      expect(world.inspect().energy).toBeGreaterThan(0.35);
      expect(world.inspect().gain).toBeGreaterThan(0.6);
      probe.held = false;
      probe.inside = false;
      let frames = 0;
      while (world.inspect().energy > 0 && frames < 600) {
        world.frame(camera, 1000, 640, 1 / 30);
        frames++;
      }
      expect(frames).toBeLessThan(600);
      expect(world.inspect().gain).toBe(0);
    } finally {
      probe.held = false;
      probe.inside = false;
      probe.travel = 0;
      world.detach();
    }
  });
});
