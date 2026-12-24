// @vitest-environment jsdom
import { bindStylus, stylus } from "@/flavors/ebru/components/scene/pointer";
import { holdTool } from "@/flavors/ebru/lib/marbling/hand";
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
  id = 1,
  target: EventTarget = host,
  buttons = type === "pointerup" ? 0 : 1
) {
  // A real pointer event bubbles to the window, where the release is heard.
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      clientX: x,
      clientY: y,
      button: 0,
      buttons,
      pointerId: id,
      pointerType,
    })
  );
}

describe("the stylus", () => {
  it("lifts when a press is released off the bath: a hover then never combs", () => {
    fire("pointerdown", 100, 50);
    fire("pointermove", 150, 50);
    fire("pointerup", 400, 300, "mouse", 1, document.body);
    expect(stylus.drop).toBe(false);
    stylus.stroke = false;
    fire("pointermove", 120, 50, "mouse", 1, host, 0);
    fire("pointermove", 140, 50, "mouse", 1, host, 0);
    expect(stylus.comb).toBe(false);
  });

  it("drops nothing when a press without a move is released off the bath", () => {
    fire("pointerdown", 100, 50, "touch");
    fire("pointerup", 400, 300, "touch", 1, document.body);
    expect(stylus.drop).toBe(false);
  });

  it("ends a press whose release went unseen at the next buttonless move", () => {
    fire("pointerdown", 100, 50);
    fire("pointermove", 130, 50, "mouse", 1, host, 0);
    fire("pointermove", 160, 50, "mouse", 1, host, 0);
    expect(stylus.comb).toBe(false);
  });

  it("is never selected or dragged away as an image", () => {
    expect(host.style.userSelect).toBe("none");
    const drag = new Event("dragstart", { cancelable: true });
    host.dispatchEvent(drag);
    expect(drag.defaultPrevented).toBe(true);
  });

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

describe("the tool in hand", () => {
  afterEach(() => {
    holdTool("hand");
    stylus.stroke = false;
    stylus.drop = false;
  });

  it("the comb draws only while pressed, and always combs", () => {
    holdTool("comb");
    fire("pointermove", 20, 50, "mouse", 1, host, 0);
    fire("pointermove", 60, 50, "mouse", 1, host, 0);
    expect(stylus.stroke).toBe(false);
    fire("pointerdown", 60, 50);
    fire("pointermove", 90, 50);
    fire("pointermove", 120, 50);
    expect(stylus.stroke).toBe(true);
    expect(stylus.comb).toBe(true);
    fire("pointerup", 120, 50);
  });

  it("a touch drag with the comb in hand combs, where a bare finger draws one line", () => {
    holdTool("comb");
    fire("pointerdown", 20, 50, "touch");
    fire("pointermove", 60, 52, "touch");
    fire("pointermove", 90, 52, "touch");
    expect(stylus.comb).toBe(true);
    fire("pointerup", 90, 52, "touch");
  });

  it("the stylus never combs, and never drops", () => {
    holdTool("stylus");
    fire("pointerdown", 20, 50);
    fire("pointermove", 60, 50);
    fire("pointermove", 90, 50);
    expect(stylus.stroke).toBe(true);
    expect(stylus.comb).toBe(false);
    fire("pointerup", 90, 50);
    stylus.stroke = false;
    fire("pointerdown", 100, 50);
    fire("pointerup", 100, 50, "mouse", 1, host);
    expect(stylus.drop).toBe(false);
  });

  it("the drops only fall: a drag draws nothing, a click drops", () => {
    holdTool("drops");
    fire("pointermove", 20, 50, "mouse", 1, host, 0);
    fire("pointermove", 60, 50, "mouse", 1, host, 0);
    fire("pointerdown", 60, 50);
    fire("pointermove", 120, 50);
    fire("pointerup", 120, 50, "mouse", 1, host);
    expect(stylus.stroke).toBe(false);
    expect(stylus.drop).toBe(false);
    fire("pointerdown", 50, 25);
    fire("pointerup", 50, 25, "mouse", 1, host);
    expect(stylus.drop).toBe(true);
    expect(stylus.dx).toBeCloseTo(0.25);
    expect(stylus.dy).toBeCloseTo(0.75);
  });
});
