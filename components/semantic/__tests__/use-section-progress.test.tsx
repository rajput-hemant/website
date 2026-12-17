// @vitest-environment jsdom
import * as React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSectionProgress } from "../showcase/use-section-progress";

type Callback = (
  entries: { target: Element; isIntersecting: boolean }[]
) => void;

let observerCallback: Callback = () => undefined;
const disconnect = vi.fn();
const tops = new Map<string, number>();
const frames: FrameRequestCallback[] = [];
const flushFrames = () => {
  for (const frame of frames.splice(0)) frame(0);
};

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: Callback) {
        observerCallback = callback;
      }
      observe() {}
      disconnect = disconnect;
    }
  );
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    frames.push(cb);
    return frames.length;
  });
  vi.stubGlobal("innerHeight", 1000);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      const top = tops.get(this.id) ?? 5000;
      return DOMRect.fromRect({ x: 0, y: top, width: 100, height: 1000 });
    }
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  tops.clear();
  frames.length = 0;
});

function Story() {
  const ids = ["problem", "approach", "result"];
  const { current, progress, overall } = useSectionProgress(ids, { steps: 10 });
  return (
    <>
      {ids.map((id) => (
        <section key={id} id={id} />
      ))}
      <output>{`${current} ${progress} ${overall.toFixed(2)}`}</output>
    </>
  );
}

const sections = () =>
  ["problem", "approach", "result"].map((id) => document.getElementById(id));

describe("useSectionProgress", () => {
  it("reports the section at the activation line and how far through it", () => {
    render(<Story />);
    tops.set("problem", -250);
    tops.set("approach", 750);
    const [problem, approach] = sections();
    act(() => {
      observerCallback([
        { target: problem ?? document.body, isIntersecting: true },
        { target: approach ?? document.body, isIntersecting: true },
      ]);
      flushFrames();
    });
    // Line at 350: 600 px into a 1000 px section.
    expect(screen.getByRole("status").textContent).toBe("problem 0.6 0.20");

    tops.set("problem", -1000);
    tops.set("approach", 0);
    act(() => {
      window.dispatchEvent(new Event("scroll"));
      window.dispatchEvent(new Event("scroll"));
      expect(frames).toHaveLength(1);
      flushFrames();
    });
    expect(screen.getByRole("status").textContent).toBe("approach 0.4 0.47");
  });

  it("stops observing on unmount", () => {
    const { unmount } = render(<Story />);
    unmount();
    expect(disconnect).toHaveBeenCalled();
  });
});
