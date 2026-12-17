// @vitest-environment jsdom
import { bindStylus, stylus } from "@/flavors/ebru/components/scene/pointer";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

let host: HTMLElement;
let unbind = () => {};

beforeEach(() => {
  host = document.createElement("div");
  host.getBoundingClientRect = () =>
    DOMRect.fromRect({ x: 0, y: 0, width: 200, height: 100 });
  document.body.append(host);
  unbind = bindStylus(host);
});

afterEach(() => {
  unbind();
  host.remove();
});

function fire(
  type: string,
  x: number,
  y: number,
  pointerType = "mouse",
  id = 1
) {
  host.dispatchEvent(
    new PointerEvent(type, {
      clientX: x,
      clientY: y,
      button: 0,
      pointerId: id,
      pointerType,
    })
  );
}

describe("the stylus", () => {
  it("lets the page scroll vertically on touch", () => {
    expect(host.style.touchAction).toBe("pan-y");
  });

  it("drops ink on a tap, without a stroke", () => {
    fire("pointerdown", 100, 50, "touch");
    fire("pointerup", 100, 50, "touch");
    expect(stylus.drop).toBe(true);
    expect(stylus.stroke).toBe(false);
    expect(stylus.dx).toBeCloseTo(0.5);
    // y runs up, as the shader reads it.
    expect(stylus.dy).toBeCloseTo(0.5);
  });

  it("does not draw or drop on a vertical swipe: the page scrolls", () => {
    fire("pointerdown", 100, 20, "touch");
    fire("pointermove", 101, 40, "touch");
    fire("pointermove", 102, 80, "touch");
    fire("pointerup", 102, 80, "touch");
    expect(stylus.stroke).toBe(false);
    expect(stylus.drop).toBe(false);
  });

  it("draws on a sideways drag past the slop, and does not drop after it", () => {
    fire("pointerdown", 20, 50, "touch");
    fire("pointermove", 24, 50, "touch");
    expect(stylus.stroke).toBe(false);
    fire("pointermove", 40, 51, "touch");
    fire("pointermove", 80, 52, "touch");
    expect(stylus.stroke).toBe(true);
    expect(stylus.x1).toBeCloseTo(0.4);
    fire("pointerup", 80, 52, "touch");
    expect(stylus.drop).toBe(false);
  });

  it("strokes with a fine pointer as it moves, and combs while pressed", () => {
    fire("pointermove", 10, 50);
    fire("pointermove", 30, 50);
    expect(stylus.stroke).toBe(true);
    expect(stylus.comb).toBe(false);
    expect(stylus.inside).toBe(true);
    stylus.stroke = false;
    fire("pointerdown", 30, 50);
    fire("pointermove", 60, 50);
    fire("pointermove", 90, 50);
    expect(stylus.stroke).toBe(true);
    expect(stylus.comb).toBe(true);
    fire("pointerup", 90, 50);
    expect(stylus.drop).toBe(false);
    fire("pointerleave", 90, 50);
    expect(stylus.inside).toBe(false);
  });

  it("clears what it wrote when unbound", () => {
    fire("pointerdown", 100, 50);
    fire("pointerup", 100, 50);
    expect(stylus.drop).toBe(true);
    unbind();
    unbind = () => {};
    expect(stylus.drop).toBe(false);
    expect(host.style.touchAction).toBe("");
  });
});
