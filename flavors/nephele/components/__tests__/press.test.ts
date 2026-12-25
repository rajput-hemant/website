/**
 * @vitest-environment jsdom
 */
import { bindBarograph } from "@/flavors/nephele/components/barograph/bind-barograph";
import { bindTissue } from "@/flavors/nephele/components/spread/bind-tissue";
import { bindWheel } from "@/flavors/nephele/components/wheel/bind-wheel";
import { afterEach, beforeAll, describe, expect, test } from "vitest";

const mount = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  const first = host.firstElementChild;
  if (!(first instanceof HTMLElement)) throw new Error("no element");
  return first;
};

const find = (root: Element, selector: string) => {
  const el = root.querySelector(selector);
  if (!(el instanceof HTMLElement)) throw new Error(`no ${selector}`);
  return el;
};

const pointer = (
  type: string,
  init: { x?: number; y?: number; buttons?: number } = {}
) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: init.x ?? 0,
    clientY: init.y ?? 0,
    pointerId: 1,
    pointerType: "mouse",
    button: 0,
    buttons: init.buttons ?? 0,
  });

/** Pressed on `el`, then let go over the page, off the surface. */
const pressAndLeave = (el: HTMLElement) => {
  el.dispatchEvent(pointer("pointerdown", { x: 10, y: 10, buttons: 1 }));
  document.body.dispatchEvent(pointer("pointerup", { x: 900, y: 10 }));
};

/** The pointer comes back over `el` with no button down, and crosses it. */
const hoverAcross = (el: HTMLElement) => {
  for (let x = 10; x <= 400; x += 30)
    el.dispatchEvent(pointer("pointermove", { x, y: 10 }));
};

/** Drawn across `el` with the button held, then (`up`) let go on it. */
const dragAcross = (el: HTMLElement, up = true) => {
  el.dispatchEvent(pointer("pointerdown", { x: 10, y: 10, buttons: 1 }));
  for (let x = 10; x <= 400; x += 30)
    el.dispatchEvent(pointer("pointermove", { x, y: 10, buttons: 1 }));
  if (up) el.dispatchEvent(pointer("pointerup", { x: 400, y: 10 }));
};

beforeAll(() => {
  // jsdom has no pointer capture.
  const proto = HTMLElement.prototype;
  if (!("setPointerCapture" in proto)) {
    Object.defineProperty(proto, "setPointerCapture", { value() {} });
    Object.defineProperty(proto, "releasePointerCapture", { value() {} });
    Object.defineProperty(proto, "hasPointerCapture", {
      value: () => false,
    });
  }
  document.documentElement.dataset.motion = "off";
});

afterEach(() => {
  document.body.innerHTML = "";
});

const tissueHtml = `<div class="nf-verso">
  <div data-tissue data-flat>
    <svg data-curl>
      <linearGradient data-curl-wash="front"><stop/><stop/></linearGradient>
      <linearGradient data-curl-wash="back"><stop/><stop/></linearGradient>
      <linearGradient data-curl-wash="shadow"><stop/><stop/></linearGradient>
      <rect data-curl-flip/><rect data-curl-shadow/>
      <path data-curl-front d=""/><path data-curl-back d=""/>
      <g data-curl-key></g>
    </svg>
    <div data-tissue-hit></div>
  </div>
  <button data-tissue-toggle aria-pressed="false">Lift the tissue</button>
</div>`;

describe("the tissue", () => {
  test("a press let go off the sheet ends: a later hover lifts nothing", () => {
    const verso = mount(tissueHtml);
    const tissue = find(verso, "[data-tissue]");
    const hit = find(verso, "[data-tissue-hit]");
    const off = bindTissue(tissue);
    pressAndLeave(hit);
    hoverAcross(hit);
    expect(tissue.hasAttribute("data-lifted")).toBe(false);
    expect(tissue.hasAttribute("data-flat")).toBe(true);
    expect(
      find(verso, "[data-tissue-toggle]").getAttribute("aria-pressed")
    ).toBe("false");
    // The sheet still answers a real drag.
    dragAcross(hit);
    expect(tissue.hasAttribute("data-lifted")).toBe(true);
    off();
  });

  test("a move with no button down ends a press whose release was lost", () => {
    const verso = mount(tissueHtml);
    const tissue = find(verso, "[data-tissue]");
    const hit = find(verso, "[data-tissue-hit]");
    const off = bindTissue(tissue);
    hit.dispatchEvent(pointer("pointerdown", { x: 10, y: 10, buttons: 1 }));
    hoverAcross(hit);
    expect(tissue.hasAttribute("data-lifted")).toBe(false);
    expect(tissue.hasAttribute("data-flat")).toBe(true);
    off();
  });

  test("a surface never starts a native drag", () => {
    const verso = mount(tissueHtml);
    const hit = find(verso, "[data-tissue-hit]");
    const off = bindTissue(find(verso, "[data-tissue]"));
    const drag = new Event("dragstart", { bubbles: true, cancelable: true });
    hit.dispatchEvent(drag);
    expect(drag.defaultPrevented).toBe(true);
    expect(hit.style.userSelect).toBe("none");
    off();
    expect(hit.style.userSelect).toBe("");
  });
});

const baroHtml = `<section data-barograph data-start="0" data-months="24">
  <div data-drum style="width: 400px"></div>
  <input type="range" data-baro-range min="0" max="24" value="12" />
  <p data-baro-when></p>
  <ul><li data-from="0" data-to="24">Role</li></ul>
</section>`;

describe("the barograph", () => {
  test("a press let go off the drum ends: a later hover winds nothing", () => {
    const baro = mount(baroHtml);
    const drum = find(baro, "[data-drum]");
    const range = baro.querySelector("input");
    const off = bindBarograph(baro);
    pressAndLeave(drum);
    hoverAcross(drum);
    expect(range?.value).toBe("12");
    expect(baro.hasAttribute("data-winding")).toBe(false);
    off();
  });

  test("a move with no button down ends a press whose release was lost", () => {
    const baro = mount(baroHtml);
    const drum = find(baro, "[data-drum]");
    const off = bindBarograph(baro);
    drum.dispatchEvent(pointer("pointerdown", { x: 10, y: 10, buttons: 1 }));
    hoverAcross(drum);
    expect(baro.querySelector("input")?.value).toBe("12");
    off();
  });
});

const wheelHtml = `<section data-register><div data-wheel data-count="3">
  <div data-wheel-dial></div>
  <input type="range" data-wheel-range min="0" max="2" value="0" />
  <div data-wheel-reading="0"><h3>A</h3></div>
  <div data-wheel-reading="1" hidden><h3>B</h3></div>
  <div data-wheel-reading="2" hidden><h3>C</h3></div>
</div></section>`;

describe("the register wheel", () => {
  test("a press let go off the disc neither turns it nor steps it", () => {
    const section = mount(wheelHtml);
    const wheel = find(section, "[data-wheel]");
    const dial = find(section, "[data-wheel-dial]");
    const off = bindWheel(wheel);
    const turn = wheel.style.getPropertyValue("--turn");
    pressAndLeave(dial);
    hoverAcross(dial);
    expect(wheel.style.getPropertyValue("--turn")).toBe(turn);
    expect(wheel.hasAttribute("data-turning")).toBe(false);
    expect(section.querySelector("input")?.value).toBe("0");
    off();
  });

  test("a turn whose release was lost settles square", () => {
    const section = mount(wheelHtml);
    const wheel = find(section, "[data-wheel]");
    const dial = find(section, "[data-wheel-dial]");
    const off = bindWheel(wheel);
    dragAcross(dial, false);
    expect(wheel.hasAttribute("data-turning")).toBe(true);
    dial.dispatchEvent(pointer("pointermove", { x: 30, y: 200 }));
    expect(wheel.hasAttribute("data-turning")).toBe(false);
    const turn = Number.parseFloat(wheel.style.getPropertyValue("--turn"));
    expect(Math.abs(turn % 120)).toBeLessThan(0.01);
    off();
  });

  test("a tap let go on the disc still brings up the next group", () => {
    const section = mount(wheelHtml);
    const dial = find(section, "[data-wheel-dial]");
    const off = bindWheel(find(section, "[data-wheel]"));
    dial.dispatchEvent(pointer("pointerdown", { x: 10, y: 10, buttons: 1 }));
    dial.dispatchEvent(pointer("pointerup", { x: 10, y: 10 }));
    expect(section.querySelector("input")?.value).toBe("1");
    off();
  });
});

describe("a native range under a finger", () => {
  const setup = () => {
    const host = mount(
      `<label><span>Name</span><input type="range" min="0" max="10" step="1" value="5" /></label>`
    );
    const range = host.querySelector("input");
    if (!range) throw new Error("no range");
    range.getBoundingClientRect = () => new DOMRect(0, 0, 216, 40);
    const seen: string[] = [];
    range.addEventListener("input", () => seen.push(range.value));
    return { host, range, seen };
  };
  const touch = (type: string, x: number, y: number, buttons = 1) =>
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      pointerId: 9,
      pointerType: "touch",
      button: 0,
      buttons,
    });

  test("an upright swipe scrolls and leaves it; a tap or a sideways draw sets it", async () => {
    const { scrubRange } =
      await import("@/flavors/nephele/components/site/press");
    const { host, range, seen } = setup();
    const off = scrubRange(host, range);
    expect(range.style.pointerEvents).toBe("none");
    expect(host.style.touchAction).toBe("pan-y");
    // Upright from near the far end: nothing changes.
    host.dispatchEvent(touch("pointerdown", 200, 20));
    host.dispatchEvent(touch("pointermove", 202, 50));
    host.dispatchEvent(touch("pointermove", 203, 90));
    window.dispatchEvent(touch("pointerup", 203, 90, 0));
    expect(range.value).toBe("5");
    expect(seen).toEqual([]);
    // A tap sets it where it lands.
    host.dispatchEvent(touch("pointerdown", 8, 20));
    window.dispatchEvent(touch("pointerup", 8, 20, 0));
    expect(range.value).toBe("0");
    // A sideways draw follows the finger.
    host.dispatchEvent(touch("pointerdown", 20, 20));
    host.dispatchEvent(touch("pointermove", 108, 22));
    expect(range.value).toBe("5");
    host.dispatchEvent(touch("pointermove", 208, 22));
    window.dispatchEvent(touch("pointerup", 208, 22, 0));
    expect(range.value).toBe("10");
    // A press on the label's words is not on the track.
    host.dispatchEvent(touch("pointerdown", 100, 120));
    window.dispatchEvent(touch("pointerup", 100, 120, 0));
    expect(range.value).toBe("10");
    off();
    expect(range.style.pointerEvents).toBe("");
  });
});
