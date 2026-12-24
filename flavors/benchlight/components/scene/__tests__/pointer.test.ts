// @vitest-environment jsdom
import { bindSwitch } from "@/flavors/benchlight/components/bench/stage-switch";
import {
  bindLamp,
  lamp,
  orbit,
} from "@/flavors/benchlight/components/scene/pointer";
import { setPageHover } from "@/flavors/benchlight/lib/neon/hover";
import { power, setPower } from "@/flavors/benchlight/lib/neon/power";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

let host: HTMLElement;
let unbind = () => {};

beforeEach(() => {
  setPower("auto");
  setPageHover(-1);
  document.documentElement.dataset.theme = "light";
  host = document.createElement("div");
  host.getBoundingClientRect = () =>
    DOMRect.fromRect({ x: 0, y: 0, width: 200, height: 100 });
  // jsdom has no pointer capture.
  host.setPointerCapture = () => {};
  host.releasePointerCapture = () => {};
  host.hasPointerCapture = () => false;
  document.body.append(host);
  const offLamp = bindLamp(host);
  const offSwitch = bindSwitch(host);
  unbind = () => {
    offLamp();
    offSwitch();
  };
});

afterEach(() => {
  unbind();
  host.remove();
  setPower("auto");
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
      buttons: type === "pointerdown" || type === "pointermove" ? 1 : 0,
      pointerId: id,
      pointerType,
      bubbles: true,
    })
  );
}

describe("the hand lamp and the stage's switch", () => {
  it("lets the page scroll vertically on touch", () => {
    expect(host.style.touchAction).toBe("pan-y");
  });

  it("follows a mouse in the stage's own -1..1, y up", () => {
    fire("pointermove", 150, 25);
    expect(lamp.inside).toBe(true);
    expect(lamp.x).toBeCloseTo(0.5);
    expect(lamp.y).toBeCloseTo(0.5);
    fire("pointerleave", 150, 25);
    expect(lamp.inside).toBe(false);
  });

  it("is not carried by a finger", () => {
    fire("pointermove", 10, 10, "touch");
    expect(lamp.inside).toBe(false);
  });

  it("throws the switch on a click: by day, a cold sign lights", () => {
    fire("pointerdown", 100, 50);
    fire("pointerup", 101, 50);
    expect(power()).toBe("on");
    fire("pointerdown", 100, 50);
    fire("pointerup", 100, 50);
    expect(power()).toBe("off");
  });

  it("by night, the first throw puts the lit sign out", () => {
    document.documentElement.dataset.theme = "dark";
    fire("pointerdown", 100, 50);
    fire("pointerup", 100, 50);
    expect(power()).toBe("off");
  });

  it("throws the switch on a tap that never moved", () => {
    fire("pointerdown", 100, 50, "touch");
    fire("pointerup", 100, 50, "touch");
    expect(power()).toBe("on");
  });

  it("never throws it on a swipe: the page scrolls instead", () => {
    fire("pointerdown", 100, 20, "touch");
    fire("pointermove", 101, 40, "touch");
    fire("pointermove", 102, 80, "touch");
    fire("pointerup", 102, 80, "touch");
    expect(power()).toBe("auto");
  });

  it("walks round on a finger that goes sideways, only round, and throws nothing", () => {
    fire("pointerdown", 100, 50, "touch");
    fire("pointermove", 106, 51, "touch");
    expect(orbit.held).toBe(false);
    fire("pointermove", 140, 54, "touch");
    expect(orbit.held).toBe(true);
    expect(orbit.yaw).toBeLessThan(0);
    expect(orbit.pitch).toBe(0);
    fire("pointerup", 140, 54, "touch");
    expect(orbit.held).toBe(false);
    expect(orbit.yaw).toBe(0);
    expect(power()).toBe("auto");
    // The tap after it is the switch again.
    fire("pointerdown", 100, 50, "touch");
    fire("pointerup", 100, 50, "touch");
    expect(power()).not.toBe("auto");
  });

  it("never walks on a finger that goes up or down first", () => {
    fire("pointerdown", 100, 50, "touch");
    fire("pointermove", 102, 60, "touch");
    fire("pointermove", 140, 64, "touch");
    expect(orbit.held).toBe(false);
    fire("pointerup", 140, 64, "touch");
  });

  it("walks round and leans on a mouse drag, and comes home on release", () => {
    fire("pointerdown", 100, 50);
    fire("pointermove", 140, 70);
    expect(orbit.held).toBe(true);
    expect(orbit.pitch).toBeGreaterThan(0);
    fire("pointerup", 140, 70);
    expect(orbit.held).toBe(false);
    expect(orbit.pitch).toBe(0);
  });

  it("never throws it on a drag that wandered and came back", () => {
    fire("pointerdown", 100, 50);
    fire("pointermove", 140, 50);
    fire("pointerup", 100, 50);
    expect(power()).toBe("auto");
  });

  it("ignores a press it lost to the browser", () => {
    fire("pointerdown", 100, 50, "touch");
    fire("pointercancel", 100, 50, "touch");
    fire("pointerup", 100, 50, "touch");
    expect(power()).toBe("auto");
  });

  it("throws nothing on a press let go off the stage", () => {
    fire("pointerdown", 100, 50);
    // Released over the page, outside the stage: the window hears it.
    window.dispatchEvent(
      new PointerEvent("pointerup", {
        clientX: 100,
        clientY: 104,
        button: 0,
        pointerId: 1,
        pointerType: "mouse",
      })
    );
    fire("pointerup", 100, 50);
    expect(power()).toBe("auto");
  });

  it("ends a press let go far off the stage, so the next one is its own", () => {
    fire("pointerdown", 100, 50);
    window.dispatchEvent(
      new PointerEvent("pointerup", {
        clientX: 600,
        clientY: 400,
        button: 0,
        pointerId: 1,
        pointerType: "mouse",
      })
    );
    expect(power()).toBe("auto");
    fire("pointerdown", 100, 50);
    fire("pointerup", 100, 50);
    expect(power()).toBe("on");
  });

  it("keeps the stage's drawing from being dragged or selected", () => {
    expect(host.style.userSelect).toBe("none");
    const e = new Event("dragstart", { cancelable: true });
    host.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
  });

  it("lets go of the stage when unbound", () => {
    fire("pointermove", 150, 25);
    unbind();
    unbind = () => {};
    expect(lamp.inside).toBe(false);
    expect(host.style.touchAction).toBe("");
    expect(host.style.userSelect).toBe("");
    fire("pointerdown", 100, 50);
    fire("pointerup", 100, 50);
    expect(power()).toBe("auto");
  });
});
