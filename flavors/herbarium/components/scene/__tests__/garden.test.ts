// @vitest-environment jsdom
import { encodeBed } from "@/flavors/herbarium/lib/specimen/bed-layout";
import {
  encodeGrowth,
  growthParams,
} from "@/flavors/herbarium/lib/specimen/grow";
import { sow } from "@/flavors/herbarium/lib/specimen/sow";
import { sliceBoard } from "@/flavors/herbarium/lib/xylem-slice";
import {
  BufferGeometry,
  Group,
  PerspectiveCamera,
  ShaderMaterial,
} from "three";
import { afterEach, describe, expect, it, vi } from "vitest";

import { sceneStore } from "@/lib/scene/store";

import { bindGarden, type GardenColors } from "../bind-garden";
import { Garden, growthEase } from "../garden";
import { createMaterials, createUniforms } from "../specimen-mesh";

const board = (slug: string, year = 2022) =>
  encodeGrowth(
    growthParams(
      { slug, year, stack: ["a", "b", "c"], status: "maintained" },
      2026
    )
  );

const colors: GardenColors = {
  ink: "#111111",
  leaf: "#00ff00",
  dried: "#999900",
  bloom: "#660099",
  accent: "#5b3f8f",
};

const still = { x: 0, y: 0, inside: false };

/** Runs frames of `dt` until the garden settles, or gives up after `max`. */
function run(
  garden: Garden,
  camera: PerspectiveCamera,
  max = 600,
  dt = 1 / 60
) {
  let frames = 0;
  while (garden.frame(dt, still, camera, 0.8) && frames < max) frames++;
  return frames;
}

afterEach(() => {
  sceneStore.setState({ board: null });
  vi.restoreAllMocks();
});

describe("growth easing", () => {
  it("starts at 0, ends at 1 and never runs backwards", () => {
    expect(growthEase(0)).toBe(0);
    expect(growthEase(1)).toBeCloseTo(1, 10);
    let last = 0;
    for (let i = 1; i <= 100; i++) {
      const v = growthEase(i / 100);
      expect(v).toBeGreaterThanOrEqual(last);
      last = v;
    }
  });
});

describe("the garden", () => {
  it("shows the first plant grown, then lets it withdraw and grows the next", () => {
    const garden = new Garden();
    const camera = new PerspectiveCamera(18, 1, 0.1, 80);
    garden.show(board("one"), "instant");
    expect(garden.progress).toBe(1);
    expect(run(garden, camera)).toBe(0);

    garden.show(board("two"), "regrow");
    expect(garden.frame(0.1, still, camera, 0.8)).toBe(true);
    expect(garden.progress).toBeLessThan(1);
    const frames = run(garden, camera);
    expect(frames).toBeGreaterThan(60);
    expect(frames).toBeLessThan(400);
    expect(garden.progress).toBeCloseTo(1, 6);
    expect(garden.current).toBe(board("two"));
    // The camera is framed for the plant: a view offset is set.
    expect(camera.view?.enabled).toBe(true);
    garden.dispose();
  });

  it("sprouts a new sheet's plant from seed without a withdrawal", () => {
    const garden = new Garden();
    garden.show(board("one"), "instant");
    garden.show(board("two"), "sprout");
    expect(garden.progress).toBe(0);
    garden.dispose();
  });

  it("sways when the pointer passes and comes to rest", () => {
    const garden = new Garden();
    const camera = new PerspectiveCamera(18, 1, 0.1, 80);
    garden.show(board("one"), "instant");
    garden.frame(1 / 60, { x: -0.5, y: 0, inside: true }, camera, 0.8);
    expect(
      garden.frame(1 / 60, { x: 0.4, y: 0.2, inside: true }, camera, 0.8)
    ).toBe(true);
    expect(garden.uniforms.uBend.value.length()).toBeGreaterThan(0);
    expect(run(garden, camera, 2000)).toBeLessThan(2000);
    expect(garden.uniforms.uBend.value.length()).toBeLessThan(1e-3);
    garden.dispose();
  });

  it("keeps a few specimens and frees the rest, then everything on dispose", () => {
    const geometries = vi.spyOn(BufferGeometry.prototype, "dispose");
    const materials = vi.spyOn(ShaderMaterial.prototype, "dispose");
    const garden = new Garden();
    const camera = new PerspectiveCamera(18, 1, 0.1, 80);
    for (let i = 0; i < 9; i++) {
      garden.show(board(`plant-${i}`), "regrow");
      run(garden, camera);
    }
    // Nine built, six kept: three evicted, three geometries each.
    expect(geometries).toHaveBeenCalledTimes(9);
    garden.dispose();
    expect(geometries).toHaveBeenCalledTimes(27);
    expect(materials).toHaveBeenCalledTimes(3);
  });
});

describe("the materials", () => {
  it("encode their linear colours for the canvas, so the live plant matches its poster", () => {
    const materials = createMaterials(createUniforms());
    for (const material of [
      materials.lines,
      materials.blades,
      materials.tubes,
    ]) {
      expect(material.fragmentShader).toContain(
        "#include <colorspace_fragment>"
      );
    }
    materials.dispose();
  });
});

describe("binding the garden", () => {
  const slot = { current: document.createElement("div") };

  it("survives a StrictMode double mount with one live garden and no stray listeners", () => {
    sceneStore.setState({ board: board("one") });
    const scene = new Group();
    const first = bindGarden(scene, slot, () => colors);
    first.detach();
    expect(scene.children).toHaveLength(0);
    const second = bindGarden(scene, slot, () => colors);
    // One garden, one bed and one slice, the last two hidden until their boards arrive.
    expect(scene.children).toHaveLength(3);

    const firstShow = vi.spyOn(first.garden, "show");
    const firstSow = vi.spyOn(first.garden, "sow");
    sceneStore.setState({ board: board("two") });
    sow();
    expect(firstShow).not.toHaveBeenCalled();
    expect(firstSow).not.toHaveBeenCalled();
    expect(second.garden.current).toBe(board("two"));

    second.detach();
    expect(scene.children).toHaveLength(0);
    const secondShow = vi.spyOn(second.garden, "show");
    sceneStore.setState({ board: board("three") });
    expect(secondShow).not.toHaveBeenCalled();
  });

  it("shows the bed for a bed board and the garden again for a sheet", () => {
    sceneStore.setState({ board: board("one") });
    const scene = new Group();
    const bound = bindGarden(scene, slot, () => colors);
    const [gardenRoot, bedRoot, sliceRoot] = scene.children;
    expect(gardenRoot?.visible).toBe(true);
    expect(bedRoot?.visible).toBe(false);
    expect(sliceRoot?.visible).toBe(false);
    sceneStore.setState({
      board: encodeBed([
        { slug: "one", board: board("one") },
        { slug: "two", board: board("two") },
      ]),
    });
    expect(gardenRoot?.visible).toBe(false);
    expect(bedRoot?.visible).toBe(true);
    expect(bedRoot?.children[0]?.children).toHaveLength(1);
    sceneStore.setState({ board: board("three") });
    expect(gardenRoot?.visible).toBe(true);
    expect(bedRoot?.visible).toBe(false);
    // The field record's slice, then a sheet again.
    sceneStore.setState({
      board: sliceBoard([{ start: 24290, end: 24305 }], 24320),
    });
    expect(sliceRoot?.visible).toBe(true);
    expect(gardenRoot?.visible).toBe(false);
    expect(bedRoot?.visible).toBe(false);
    sceneStore.setState({ board: board("four") });
    expect(sliceRoot?.visible).toBe(false);
    expect(gardenRoot?.visible).toBe(true);
    bound.detach();
    expect(scene.children).toHaveLength(0);
  });

  it("re-reads the colours when the theme flips, until detached", async () => {
    const scene = new Group();
    const read = vi.fn(() => colors);
    const bound = bindGarden(scene, slot, read);
    expect(read).toHaveBeenCalledTimes(1);
    document.documentElement.dataset.theme = "dark";
    await Promise.resolve();
    expect(read).toHaveBeenCalledTimes(2);
    bound.detach();
    document.documentElement.dataset.theme = "light";
    await Promise.resolve();
    expect(read).toHaveBeenCalledTimes(2);
  });
});
