// @vitest-environment jsdom
import { rethrow } from "@/flavors/kiln/lib/rethrow";
import { encodeVessel, readSource } from "@/flavors/kiln/lib/vessel/form";
import { BufferGeometry, Material, PerspectiveCamera, Scene } from "three";
import { afterEach, describe, expect, it, vi } from "vitest";

import { sceneStore } from "@/lib/scene/store";

import { bindStudio, type StudioColors } from "../bind-studio";
import { Studio } from "../studio";

const board = (slug: string, parts = 3) =>
  encodeVessel(
    readSource(
      {
        slug,
        year: 2022,
        stack: Array.from({ length: parts }, (_, i) => `t${i}`),
        status: "active",
      },
      2026
    )
  );

const colors: StudioColors = {
  light: { key: "#ffffff", sky: "#eeeeee", floor: "#cccccc" },
  shadow: "#000000",
  wheel: "#888888",
};

const still = () => ({ delta: 0, dragging: false, fling: 0 });

/** Runs frames until the studio rests, or gives up after `max`. */
function run(
  studio: Studio,
  camera: PerspectiveCamera,
  max = 2000,
  dt = 1 / 60
) {
  let frames = 0;
  while (studio.frame(dt, camera, 0.8, still()) && frames < max) frames++;
  return frames;
}

afterEach(() => {
  sceneStore.setState({ board: null });
  vi.restoreAllMocks();
});

describe("the studio", () => {
  it("shows the first pot finished, at rest, with no frames to run", () => {
    const studio = new Studio(1);
    const camera = new PerspectiveCamera(10, 0.8, 0.1, 80);
    studio.show(board("one"), "instant");
    expect(studio.resting).toBe(true);
    expect(run(studio, camera)).toBeLessThan(200);
    expect(studio.frame(1 / 60, camera, 0.8, still())).toBe(false);
    studio.dispose();
  });

  it("frames the first pot as its poster from the very first frame", () => {
    for (const slug of ["one", "tall-jar", "a-wide-bowl"]) {
      const settled = new PerspectiveCamera(10, 0.8, 0.1, 80);
      const reference = new Studio(1);
      reference.show(board(slug), "instant");
      run(reference, settled);
      reference.dispose();
      const camera = new PerspectiveCamera(10, 0.8, 0.1, 80);
      const studio = new Studio(1);
      studio.show(board(slug), "instant");
      // The first frame neither zooms nor asks for another.
      expect(studio.frame(1 / 60, camera, 0.8, still())).toBe(false);
      expect(camera.position.distanceTo(settled.position)).toBeLessThan(1e-9);
      studio.dispose();
    }
  });

  it("throws the next pot from the lump and comes to rest", () => {
    const studio = new Studio(1);
    const camera = new PerspectiveCamera(10, 0.8, 0.1, 80);
    studio.show(board("one"), "instant");
    run(studio, camera);
    studio.show(board("two", 6), "throw");
    expect(studio.frame(0.1, camera, 0.8, still())).toBe(true);
    expect(studio.resting).toBe(false);
    const frames = run(studio, camera);
    expect(frames).toBeGreaterThan(60);
    expect(frames).toBeLessThan(2000);
    expect(studio.resting).toBe(true);
    studio.dispose();
  });

  it("coasts after a fling, then stops", () => {
    const studio = new Studio(1);
    const camera = new PerspectiveCamera(10, 0.8, 0.1, 80);
    studio.show(board("one"), "instant");
    run(studio, camera);
    expect(
      studio.frame(1 / 60, camera, 0.8, {
        delta: 0.05,
        dragging: false,
        fling: 6,
      })
    ).toBe(true);
    const frames = run(studio, camera);
    expect(frames).toBeGreaterThan(30);
    expect(frames).toBeLessThan(400);
    expect(studio.frame(1 / 60, camera, 0.8, still())).toBe(false);
    studio.dispose();
  });

  it("lets the clock sleep while a pot is held still, and does not coast after", () => {
    const studio = new Studio(1);
    const camera = new PerspectiveCamera(10, 0.8, 0.1, 80);
    studio.show(board("one"), "instant");
    run(studio, camera);
    const held = { delta: 0.2, dragging: true, fling: 0 };
    expect(studio.frame(1 / 60, camera, 0.8, held)).toBe(true);
    // Held still, only the throwing lines fade with the wheel's speed, then it sleeps.
    held.delta = 0;
    let fading = 0;
    while (studio.frame(1 / 60, camera, 0.8, held) && fading < 600) fading++;
    expect(fading).toBeLessThan(120);
    expect(studio.frame(1 / 60, camera, 0.8, held)).toBe(false);
    held.dragging = false;
    expect(studio.frame(1 / 60, camera, 0.8, held)).toBe(false);
    studio.dispose();
  });

  it("tilts the view up while a hand lifts it, and eases back to rest", () => {
    const studio = new Studio(1);
    const camera = new PerspectiveCamera(10, 0.8, 0.1, 80);
    studio.show(board("one"), "instant");
    run(studio, camera);
    const restY = camera.position.y;
    const lifted = { delta: 0, dragging: false, fling: 0, lift: 0.6 };
    let frames = 0;
    while (studio.frame(1 / 60, camera, 0.8, lifted) && frames < 600) frames++;
    expect(frames).toBeLessThan(120);
    // Higher, and still looking at the pot.
    expect(camera.position.y).toBeGreaterThan(restY + 0.5);
    expect(studio.frame(1 / 60, camera, 0.8, lifted)).toBe(false);
    lifted.lift = 0;
    run(studio, camera);
    expect(camera.position.y).toBeCloseTo(restY, 6);
    expect(studio.frame(1 / 60, camera, 0.8, still())).toBe(false);
    studio.dispose();
  });

  it("pulls the wall up only while a hand holds the throw, and rests it between", () => {
    const studio = new Studio(1);
    const camera = new PerspectiveCamera(10, 0.8, 0.1, 80);
    studio.show(board("one"), "instant");
    run(studio, camera);
    studio.rethrow(true);
    // Held for a second: past the reclaim and the drop, part way up.
    for (let i = 0; i < 60; i++) studio.frame(1 / 60, camera, 0.8, still());
    const first = studio.pulled ?? -1;
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(1);
    // Let go: the wall stands where it was and the clock sleeps.
    studio.letGo(false);
    run(studio, camera);
    expect(studio.pulled).toBeCloseTo(first, 5);
    expect(studio.frame(1 / 60, camera, 0.8, still())).toBe(false);
    // A hand back on it picks it up where it stood, not from the lump.
    studio.rethrow(true);
    studio.frame(1 / 60, camera, 0.8, still());
    expect(studio.pulled ?? -1).toBeGreaterThan(first);
    // A quick tap's release runs it on to the firing and rest.
    studio.letGo(true);
    expect(run(studio, camera)).toBeLessThan(2000);
    expect(studio.resting).toBe(true);
    expect(studio.pulled).toBeNull();
    studio.dispose();
  });

  it("a held wall rises at a hand's pace, slower than a free throw", () => {
    const studio = new Studio(1);
    const camera = new PerspectiveCamera(10, 0.8, 0.1, 80);
    studio.show(board("one"), "instant");
    run(studio, camera);
    studio.rethrow(true);
    // Two and a half seconds held: a free throw would be fully up.
    for (let i = 0; i < 150; i++) studio.frame(1 / 60, camera, 0.8, still());
    expect(studio.pulled ?? -1).toBeGreaterThan(0.2);
    expect(studio.pulled ?? 1).toBeLessThan(0.6);
    studio.dispose();
  });

  it("a throw left standing finishes when the wire or a tile is used", () => {
    const studio = new Studio(1);
    const camera = new PerspectiveCamera(10, 0.8, 0.1, 80);
    studio.show(board("one"), "instant");
    run(studio, camera);
    studio.rethrow(true);
    for (let i = 0; i < 60; i++) studio.frame(1 / 60, camera, 0.8, still());
    studio.letGo(false);
    run(studio, camera);
    expect(studio.standing).toBe(true);
    // The wire: the kiln takes the pot, then the cut follows.
    studio.setCut(0.5, true);
    expect(studio.standing).toBe(false);
    expect(run(studio, camera)).toBeLessThan(2000);
    expect(studio.resting).toBe(true);
    // And again with a tile.
    studio.rethrow(true);
    for (let i = 0; i < 60; i++) studio.frame(1 / 60, camera, 0.8, still());
    studio.letGo(false);
    run(studio, camera);
    expect(studio.standing).toBe(true);
    studio.dip("tenmoku", true);
    expect(studio.standing).toBe(false);
    expect(run(studio, camera)).toBeLessThan(2000);
    expect(studio.resting).toBe(true);
    studio.dispose();
  });

  it("presents the next pot by turning it to its best side, then sleeps", () => {
    const studio = new Studio(1);
    const camera = new PerspectiveCamera(10, 0.8, 0.1, 80);
    studio.show(board("one"), "instant");
    run(studio, camera);
    studio.show(board("two", 5), "present");
    const frames = run(studio, camera);
    expect(frames).toBeGreaterThan(10);
    expect(frames).toBeLessThan(400);
    expect(studio.resting).toBe(true);
    expect(studio.frame(1 / 60, camera, 0.8, still())).toBe(false);
    studio.dispose();
  });

  it("dips the pot in another glaze and back, settling each time", () => {
    const studio = new Studio(1);
    const camera = new PerspectiveCamera(10, 0.8, 0.1, 80);
    studio.show(board("one"), "instant");
    run(studio, camera);
    studio.dip("celadon", true);
    expect(run(studio, camera)).toBeGreaterThan(5);
    expect(studio.frame(1 / 60, camera, 0.8, still())).toBe(false);
    studio.dip(null, false);
    expect(run(studio, camera)).toBeLessThan(3);
    studio.dispose();
  });

  it("cuts the half-section and closes it again without running on", () => {
    const studio = new Studio(1);
    const camera = new PerspectiveCamera(10, 0.8, 0.1, 80);
    studio.show(board("one"), "instant");
    run(studio, camera);
    studio.setCut(1, true);
    const cutting = run(studio, camera);
    expect(cutting).toBeGreaterThan(5);
    expect(cutting).toBeLessThan(400);
    studio.setCut(0.5, false);
    expect(run(studio, camera)).toBeLessThan(3);
    studio.setCut(0, true);
    expect(run(studio, camera)).toBeLessThan(400);
    expect(studio.frame(1 / 60, camera, 0.8, still())).toBe(false);
    studio.dispose();
  });

  it("moves its pots to the light material when the tier steps down", () => {
    const studio = new Studio(2);
    studio.show(board("one"), "instant");
    studio.show(board("two"), "instant");
    expect(studio.setQuality(2)).toBe(false);
    expect(studio.setQuality(1)).toBe(true);
    expect(studio.setQuality(1)).toBe(false);
    studio.dispose();
  });

  it("keeps at most four pots on the GPU and frees the rest", () => {
    const disposed = vi.spyOn(BufferGeometry.prototype, "dispose");
    const studio = new Studio(1);
    for (let i = 0; i < 9; i++) studio.show(board(`pot-${i}`), "instant");
    expect(studio.cached).toBe(4);
    expect(disposed).toHaveBeenCalledTimes(5);
    studio.dispose();
    // The four pots, the wheel and the shadow.
    expect(disposed).toHaveBeenCalledTimes(11);
    expect(studio.cached).toBe(0);
  });

  it("shows nothing for a board that is not a pot", () => {
    const studio = new Studio(1);
    studio.show("not a board", "throw");
    expect(studio.cached).toBe(0);
    expect(studio.resting).toBe(true);
    studio.dispose();
  });
});

describe("binding the studio", () => {
  it("survives a StrictMode double mount with one studio and no stray listeners", () => {
    const scene = new Scene();
    const materials = vi.spyOn(Material.prototype, "dispose");
    sceneStore.setState({ board: board("first") });

    const first = bindStudio(
      scene,
      1,
      () => colors,
      () => true
    );
    first.detach();
    expect(scene.children).toHaveLength(0);
    const mountMaterials = materials.mock.calls.length;
    expect(mountMaterials).toBeGreaterThanOrEqual(3);

    const second = bindStudio(
      scene,
      1,
      () => colors,
      () => true
    );
    expect(scene.children).toHaveLength(1);
    const show = vi.spyOn(second.studio, "show");
    const throwAgain = vi.spyOn(second.studio, "rethrow");

    sceneStore.setState({ board: board("second") });
    expect(show).toHaveBeenCalledTimes(1);
    expect(show).toHaveBeenLastCalledWith(board("second"), "throw");
    rethrow();
    expect(throwAgain).toHaveBeenCalledTimes(1);

    second.detach();
    expect(scene.children).toHaveLength(0);
    sceneStore.setState({ board: board("third") });
    rethrow();
    expect(show).toHaveBeenCalledTimes(1);
    expect(throwAgain).toHaveBeenCalledTimes(1);
  });

  it("repaints on a theme change and stops after detach", async () => {
    const scene = new Scene();
    const read = vi.fn(() => colors);
    const bound = bindStudio(scene, 1, read, () => true);
    expect(read).toHaveBeenCalledTimes(1);
    document.documentElement.dataset.theme = "dark";
    await Promise.resolve();
    expect(read).toHaveBeenCalledTimes(2);
    bound.detach();
    document.documentElement.dataset.theme = "light";
    await Promise.resolve();
    expect(read).toHaveBeenCalledTimes(2);
  });

  it("follows a tier change and stops after detach", () => {
    const scene = new Scene();
    sceneStore.setState({ tier: 2, board: board("first") });
    const bound = bindStudio(
      scene,
      2,
      () => colors,
      () => true
    );
    const quality = vi.spyOn(bound.studio, "setQuality");
    sceneStore.setState({ tier: 1 });
    expect(quality).toHaveBeenLastCalledWith(1);
    sceneStore.setState({ tier: 0 });
    expect(quality).toHaveBeenCalledTimes(1);
    bound.detach();
    sceneStore.setState({ tier: 2 });
    expect(quality).toHaveBeenCalledTimes(1);
    sceneStore.setState({ tier: 0 });
  });

  it("does not throw a pot when motion is off", () => {
    const scene = new Scene();
    sceneStore.setState({ board: board("first") });
    const bound = bindStudio(
      scene,
      1,
      () => colors,
      () => false
    );
    const show = vi.spyOn(bound.studio, "show");
    const throwAgain = vi.spyOn(bound.studio, "rethrow");
    sceneStore.setState({ board: board("second") });
    expect(show).toHaveBeenLastCalledWith(board("second"), "instant");
    rethrow();
    expect(throwAgain).not.toHaveBeenCalled();
    bound.detach();
  });
});
