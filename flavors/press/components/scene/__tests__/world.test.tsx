// @vitest-environment jsdom
import { VIEW_EVENT } from "@/flavors/press/lib/scene/views";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  flipTheme,
  geometryDisposals,
  quietCanvas,
} from "@/lib/scene/__tests__/world-harness";
import { sceneStore } from "@/lib/scene/store";

import { createWorld } from "../world";

const clock = vi.hoisted(() => ({ kick: vi.fn() }));

vi.mock("@/lib/scene/clock", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/scene/clock")>()),
  kick: clock.kick,
}));

describe("the press across a remount", () => {
  beforeEach(() => {
    quietCanvas();
    sceneStore.setState({ route: "home", hovered: null });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    clock.kick.mockClear();
  });

  it("still hears the store, the theme and the 404's refeed after detach and attach", async () => {
    const world = createWorld("AB");
    const disposed = geometryDisposals(world.root);
    world.attach()();
    expect(disposed).toHaveBeenCalled();

    const detach = world.attach();
    clock.kick.mockClear();
    sceneStore.setState({ route: "work" });
    expect(clock.kick).toHaveBeenCalled();
    clock.kick.mockClear();
    dispatchEvent(new Event(VIEW_EVENT.feed));
    expect(clock.kick).toHaveBeenCalled();
    clock.kick.mockClear();
    await flipTheme();
    expect(clock.kick).toHaveBeenCalled();
    detach();
  });

  it("hears nothing once detached", async () => {
    const world = createWorld("AB");
    world.attach()();
    clock.kick.mockClear();
    sceneStore.setState({ route: "about" });
    dispatchEvent(new Event(VIEW_EVENT.feed));
    await flipTheme();
    expect(clock.kick).not.toHaveBeenCalled();
  });
});

describe("the press's callouts", () => {
  beforeEach(() => {
    quietCanvas();
    sceneStore.setState({ route: "home", hovered: null });
  });

  const sized = (el: HTMLElement, width: number, height: number) => {
    Object.defineProperty(el, "clientWidth", { value: width });
    Object.defineProperty(el, "clientHeight", { value: height });
  };

  it("ties each callout to a point on the press, with a leader out to the label column", async () => {
    const { PerspectiveCamera } = await import("three");
    document.body.innerHTML = `
      <figure>
        <div data-scene-slot><div data-scene-root><div id="host"></div></div></div>
        <div data-press-callouts>
          <div data-callout="p1"></div>
          <div data-callout="p2"></div>
          <div data-callout="sheet"></div>
        </div>
      </figure>`;
    const host = document.getElementById("host");
    if (!host) throw new Error("no host");
    sized(host, 560, 460);
    const world = createWorld("AB");
    const camera = new PerspectiveCamera();
    world.frame(camera, 560, 460, 1 / 60);
    world.placeCallouts(camera, host);

    const column = 560 * (444 / 560);
    const placed = [
      ...document.querySelectorAll<HTMLElement>("[data-callout]"),
    ];
    expect(placed).toHaveLength(3);
    const at = placed.map((el) => {
      const m = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(
        el.style.transform
      );
      return {
        x: Number(m?.[1]),
        y: Number(m?.[2]),
        reach: Number.parseFloat(el.style.getPropertyValue("--reach")),
        hidden: el.style.visibility === "hidden",
      };
    });
    for (const a of at) {
      expect(a.hidden).toBe(false);
      expect(a.x).toBeGreaterThan(0);
      expect(a.y).toBeGreaterThan(0);
      expect(a.y).toBeLessThan(460);
      // The leader runs from the point exactly to the column.
      expect(a.x + a.reach).toBeCloseTo(column, 3);
    }
    // The P1 drum is above the P2 drum on screen, as on the poster.
    const [p1, p2] = at;
    expect(p1?.y ?? 0).toBeLessThan(p2?.y ?? 0);
  });
});
