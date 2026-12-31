// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Chime } from "../chime";
import { attachGrab } from "../grab";
import { Rocker } from "../rocker";
import { Scale } from "../scale";
import { createRunner } from "../settle";

type Played = { detune?: number; delay?: number } | undefined;
const played = vi.hoisted(() => {
  const calls: unknown[] = [];
  const options: Played[] = [];
  return { calls, options };
});
vi.mock("@/lib/sound", () => ({
  playVoice: (...args: unknown[]) => {
    played.calls.push(args);
    return true;
  },
  createGrainPool: () => ({
    play: (voice: unknown, options?: { detune?: number; delay?: number }) => {
      played.calls.push([voice, options]);
      played.options.push(options);
      return true;
    },
  }),
}));

/** Lets the chime's lazy sound imports settle: loaded, then a beat. */
const imports = async () => {
  await import("@/flavors/equipoise/lib/sound/chime-voice");
  await new Promise((resolve) => setTimeout(resolve, 50));
};

/** A frame clock the test drives: each `frame()` runs the callbacks queued so far. */
function frames() {
  let queue = new Map<number, FrameRequestCallback>();
  let id = 0;
  let now = 0;
  const requested = { count: 0 };
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    requested.count += 1;
    id += 1;
    queue.set(id, cb);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (n: number) => queue.delete(n));
  return {
    requested,
    pending: () => queue.size,
    frame(ms = 1000 / 60) {
      now += ms;
      const run = queue;
      queue = new Map();
      for (const cb of run.values()) cb(now);
    },
    /** Runs frames until none is asked for; returns how many ran. */
    drain(most = 3000) {
      let n = 0;
      while (queue.size > 0 && n < most) {
        this.frame();
        n += 1;
      }
      return n;
    },
  };
}

function pointer(
  type: string,
  init: Partial<PointerEventInit> & { pointerId?: number }
) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    ...init,
  });
  Object.defineProperty(event, "pointerId", { value: init.pointerId ?? 1 });
  Object.defineProperty(event, "pointerType", {
    value: init.pointerType ?? "mouse",
  });
  return event;
}

beforeEach(() => {
  document.documentElement.dataset.motion = "on";
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.motion;
});

describe("the frame loop", () => {
  it("runs only while something moves, and not at all with motion off", () => {
    const clock = frames();
    let left = 5;
    const runner = createRunner(() => (left -= 1) > 0);
    runner.wake();
    runner.wake();
    expect(clock.pending()).toBe(1);
    expect(clock.drain()).toBe(5);
    expect(clock.pending()).toBe(0);
    document.documentElement.dataset.motion = "off";
    runner.wake();
    expect(clock.pending()).toBe(0);
  });
});

describe("the shared pointer pattern", () => {
  it("a sideways press becomes a drag, ends on a release anywhere, and a mouse drag swallows its click", () => {
    const el = document.createElement("div");
    document.body.append(el);
    const drag = vi.fn();
    const end = vi.fn();
    const clicked = vi.fn();
    el.addEventListener("click", clicked);
    const release = attachGrab(el, { drag, end });
    el.dispatchEvent(
      pointer("pointerdown", { clientX: 10, clientY: 10, buttons: 1 })
    );
    window.dispatchEvent(
      pointer("pointermove", { clientX: 14, clientY: 10, buttons: 1 })
    );
    expect(drag).not.toHaveBeenCalled();
    window.dispatchEvent(
      pointer("pointermove", { clientX: 40, clientY: 12, buttons: 1 })
    );
    expect(drag).toHaveBeenLastCalledWith(30, expect.anything());
    document.body.dispatchEvent(
      pointer("pointerup", { clientX: 400, clientY: 12 })
    );
    expect(end).toHaveBeenCalledWith(true, expect.any(Number));
    el.click();
    expect(clicked).not.toHaveBeenCalled();
    el.click();
    expect(clicked).toHaveBeenCalledTimes(1);
    release();
    el.remove();
  });

  it("a touch drag never swallows a click, and a move with no button held ends the press", () => {
    const el = document.createElement("div");
    document.body.append(el);
    const end = vi.fn();
    const clicked = vi.fn();
    el.addEventListener("click", clicked);
    const release = attachGrab(el, { drag: vi.fn(), end });
    el.dispatchEvent(
      pointer("pointerdown", {
        clientX: 0,
        clientY: 0,
        pointerType: "touch",
        buttons: 1,
      })
    );
    window.dispatchEvent(
      pointer("pointermove", {
        clientX: 50,
        clientY: 0,
        pointerType: "touch",
        buttons: 1,
      })
    );
    window.dispatchEvent(pointer("pointercancel", { pointerType: "touch" }));
    expect(end).toHaveBeenCalledWith(true, expect.any(Number));
    el.click();
    expect(clicked).toHaveBeenCalledTimes(1);
    el.dispatchEvent(
      pointer("pointerdown", { clientX: 0, clientY: 0, buttons: 1 })
    );
    window.dispatchEvent(
      pointer("pointermove", { clientX: 50, clientY: 0, buttons: 0 })
    );
    expect(end).toHaveBeenCalledTimes(2);
    const cancelled = !el.dispatchEvent(
      new Event("dragstart", { cancelable: true })
    );
    expect(cancelled).toBe(true);
    release();
    el.remove();
  });
});

describe("the objects", () => {
  it("the scale swings when a pan is pressed and asks for no frames once it settles", () => {
    const clock = frames();
    render(<Scale letters={3} answers={1} />);
    clock.drain();
    const before = clock.requested.count;
    fireEvent.click(screen.getByRole("button", { name: /Letters 3/ }));
    const ran = clock.drain();
    expect(ran).toBeGreaterThan(30);
    expect(ran).toBeLessThan(1200);
    expect(clock.pending()).toBe(0);
    expect(clock.requested.count).toBeGreaterThan(before);
  });

  it("with motion off, pressing a pan asks for no frame", () => {
    document.documentElement.dataset.motion = "off";
    const clock = frames();
    render(<Scale letters={0} answers={0} />);
    fireEvent.click(screen.getByRole("button", { name: /Answers 0/ }));
    expect(clock.requested.count).toBe(0);
  });

  it("a letter being written weighs on the left pan", () => {
    const clock = frames();
    const { container } = render(
      <>
        <div id="start">
          <textarea aria-label="letter" />
        </div>
        <Scale letters={0} answers={0} />
      </>
    );
    clock.drain();
    expect(container.querySelector(".eq-scale-draft")).toBeNull();
    fireEvent.input(screen.getByLabelText("letter"), {
      target: { value: "A question" },
    });
    expect(container.querySelector(".eq-scale-draft")).not.toBeNull();
    expect(clock.pending()).toBe(1);
    clock.drain();
    const beam = container.querySelector(".eq-scale-beam")?.parentElement;
    expect(beam?.getAttribute("transform")).not.toBe("rotate(0.00 180 62)");
  });

  it("the toy rocks from the keyboard and comes to rest", () => {
    const clock = frames();
    render(
      <Rocker
        outline={[0, 0, 1, 0, 1, -1, 0, -1]}
        title="Signature field"
        tags={["WebGL", "GLSL", "Typography"]}
        paint="paint-red"
      />
    );
    const toy = screen.getByRole("button", {
      name: "Rock the balance toy for Signature field",
    });
    fireEvent.keyDown(toy, { key: "ArrowRight" });
    const ran = clock.drain();
    expect(ran).toBeGreaterThan(30);
    expect(clock.pending()).toBe(0);
    expect(screen.getByText("Typography")).toBeTruthy();
  });

  it("the chime rings a pressed tube, swings its neighbours and stops", () => {
    const clock = frames();
    render(
      <Chime
        lines={["One two", "One two three four five six", "One two three"]}
      />
    );
    const tubes = screen.getAllByRole("button", { name: /^Ring 0\d:/ });
    expect(tubes).toHaveLength(3);
    fireEvent.click(tubes[0] ?? document.body, { detail: 0 });
    expect(tubes[0]?.hasAttribute("data-rung")).toBe(true);
    expect(clock.drain()).toBeGreaterThan(30);
    expect(clock.pending()).toBe(0);
    expect(tubes.every((t) => t.style.transform === "")).toBe(true);
  });

  it("the chime is heard for a press, never for a mouse passing over it", async () => {
    const clock = frames();
    document.documentElement.dataset.sound = "on";
    played.calls.length = 0;
    const { container } = render(
      <Chime lines={["One two", "One two three four five six"]} />
    );
    const host = container.querySelector(".eq-chime");
    if (!host) throw new Error("no chime");
    const tubes = screen.getAllByRole("button", { name: /^Ring 0\d:/ });
    // A hover across the first tube's line: struck (it glints), in silence.
    host.dispatchEvent(
      pointer("pointermove", { clientX: 10, clientY: 80, buttons: 0 })
    );
    host.dispatchEvent(
      pointer("pointermove", { clientX: 40, clientY: 80, buttons: 0 })
    );
    expect(tubes[0]?.hasAttribute("data-rung")).toBe(true);
    clock.drain();
    await imports();
    expect(played.calls).toHaveLength(0);
    // A press is heard.
    fireEvent.click(tubes[1] ?? document.body, { detail: 0 });
    clock.drain();
    await vi.waitFor(() => expect(played.calls.length).toBeGreaterThan(0), {
      timeout: 5000,
    });
    delete document.documentElement.dataset.sound;
  });

  it("a held run across the chime sounds every tube, not only the first", async () => {
    const clock = frames();
    document.documentElement.dataset.sound = "on";
    vi.spyOn(performance, "now").mockReturnValue(10_000);
    played.calls.length = 0;
    played.options.length = 0;
    const { container } = render(
      <Chime
        lines={["One two", "One two three four five six", "One two three"]}
      />
    );
    const host = container.querySelector(".eq-chime");
    if (!host) throw new Error("no chime");
    // One coalesced move with the button held, over all three lines.
    host.dispatchEvent(
      pointer("pointermove", { clientX: 10, clientY: 80, buttons: 1 })
    );
    host.dispatchEvent(
      pointer("pointermove", { clientX: 140, clientY: 80, buttons: 1 })
    );
    await imports();
    // Three strikes, three notes, laid out a beat apart, not refused.
    const strikes = played.options.slice(0, 3);
    expect(strikes).toHaveLength(3);
    expect(new Set(strikes.map((o) => o?.detune)).size).toBe(3);
    expect(strikes.map((o) => o?.delay)).toEqual([
      0,
      0.03,
      expect.closeTo(0.06, 6),
    ]);
    clock.drain();
    vi.restoreAllMocks();
    delete document.documentElement.dataset.sound;
  });
});
