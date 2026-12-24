// @vitest-environment jsdom
import * as React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  scrubIntent,
  travelAt,
  useRangeScrub,
  valueAt,
} from "../showcase/use-range-scrub";

beforeEach(() => {
  // jsdom has no pointer capture: a spy stands in for it.
  Object.defineProperty(Element.prototype, "setPointerCapture", {
    value: vi.fn(),
    configurable: true,
    writable: true,
  });
  // The track: 216px wide from x 0, so with an 8px thumb half 0..200 is the travel.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 216, 20)
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(Element.prototype, "setPointerCapture");
});

const pointer = (
  type: string,
  init: { x?: number; y?: number; pointerType?: string; buttons?: number } = {}
) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: init.x ?? 0,
    clientY: init.y ?? 0,
    pointerId: 1,
    pointerType: init.pointerType ?? "mouse",
    button: 0,
    buttons: init.buttons ?? (type === "pointerup" ? 0 : 1),
  });

describe("scrubIntent, travelAt and valueAt", () => {
  it("waits within 8px, scrolls when upright, scrubs when sideways", () => {
    expect(scrubIntent(5, 6)).toBe("wait");
    expect(scrubIntent(3, 20)).toBe("scroll");
    expect(scrubIntent(9, 9)).toBe("scroll");
    expect(scrubIntent(-12, 4)).toBe("scrub");
  });

  it("reads the travel between the thumb's centres, clamped", () => {
    expect(travelAt(108, 0, 216, 8)).toBe(0.5);
    expect(travelAt(-40, 0, 216, 8)).toBe(0);
    expect(travelAt(400, 0, 216, 8)).toBe(1);
    expect(travelAt(10, 0, 10, 8)).toBe(0);
  });

  it("snaps a share to the range's steps", () => {
    expect(valueAt(0.5, 0, 100, 10)).toBe(50);
    expect(valueAt(0.33, 36, 212, 2)).toBe(94);
    expect(valueAt(1.2, 0, 1, 0.1)).toBe(1);
  });
});

function Range({
  onScrub,
  fine,
}: {
  onScrub: (share: number) => void;
  fine?: "press" | "skip";
}) {
  const scrub = useRangeScrub({ onScrub, fine });
  return (
    <div {...scrub} data-testid="host">
      <input
        type="range"
        aria-label="Time"
        readOnly
        className="pointer-events-none"
      />
    </div>
  );
}

describe("useRangeScrub", () => {
  it("leaves an upright finger swipe to the page", () => {
    const onScrub = vi.fn();
    render(<Range onScrub={onScrub} />);
    const host = screen.getByTestId("host");
    const touch = { pointerType: "touch" };
    act(() => {
      host.dispatchEvent(pointer("pointerdown", { x: 60, y: 10, ...touch }));
      host.dispatchEvent(pointer("pointermove", { x: 61, y: -20, ...touch }));
      // The page took it: later sideways moves of the same press do nothing.
      host.dispatchEvent(pointer("pointermove", { x: 160, y: -20, ...touch }));
      host.dispatchEvent(pointer("pointerup", { x: 160, y: -20, ...touch }));
    });
    expect(onScrub).not.toHaveBeenCalled();
  });

  it("scrubs a finger's sideways drag past 8px, and a tap", () => {
    const onScrub = vi.fn();
    render(<Range onScrub={onScrub} />);
    const host = screen.getByTestId("host");
    const touch = { pointerType: "touch" };
    act(() => {
      host.dispatchEvent(pointer("pointerdown", { x: 58, y: 10, ...touch }));
      host.dispatchEvent(pointer("pointermove", { x: 62, y: 10, ...touch }));
    });
    expect(onScrub).not.toHaveBeenCalled();
    act(() => {
      host.dispatchEvent(pointer("pointermove", { x: 108, y: 12, ...touch }));
      host.dispatchEvent(pointer("pointerup", { x: 108, y: 12, ...touch }));
    });
    expect(onScrub).toHaveBeenLastCalledWith(0.5);
    onScrub.mockClear();
    act(() => {
      host.dispatchEvent(pointer("pointerdown", { x: 158, y: 10, ...touch }));
      host.dispatchEvent(pointer("pointerup", { x: 160, y: 12, ...touch }));
    });
    expect(onScrub).toHaveBeenCalledExactlyOnceWith(0.76);
  });

  it("sets a mouse press at once, drags it, and ends on a release anywhere", () => {
    const onScrub = vi.fn();
    render(<Range onScrub={onScrub} />);
    const host = screen.getByTestId("host");
    const input = screen.getByRole("slider", { name: "Time" });
    act(() => {
      host.dispatchEvent(pointer("pointerdown", { x: 8 }));
    });
    expect(onScrub).toHaveBeenLastCalledWith(0);
    expect(document.activeElement).toBe(input);
    expect(document.documentElement.style.userSelect).toBe("none");
    act(() => {
      host.dispatchEvent(pointer("pointermove", { x: 208 }));
      window.dispatchEvent(pointer("pointerup", { x: 208 }));
    });
    expect(onScrub).toHaveBeenLastCalledWith(1);
    expect(document.documentElement.style.userSelect).toBe("");
    onScrub.mockClear();
    act(() => {
      host.dispatchEvent(pointer("pointermove", { x: 108, buttons: 0 }));
    });
    expect(onScrub).not.toHaveBeenCalled();
  });

  it("treats a move with no button held as a lost release", () => {
    const onScrub = vi.fn();
    render(<Range onScrub={onScrub} />);
    const host = screen.getByTestId("host");
    act(() => {
      host.dispatchEvent(pointer("pointerdown", { x: 8 }));
      host.dispatchEvent(pointer("pointermove", { x: 58, buttons: 0 }));
      host.dispatchEvent(pointer("pointermove", { x: 108 }));
    });
    expect(onScrub).toHaveBeenCalledExactlyOnceWith(0);
  });

  it("cancels dragstart, and with fine=skip leaves the mouse alone", () => {
    const onScrub = vi.fn();
    render(<Range onScrub={onScrub} fine="skip" />);
    const host = screen.getByTestId("host");
    const drag = new Event("dragstart", { bubbles: true, cancelable: true });
    host.dispatchEvent(drag);
    expect(drag.defaultPrevented).toBe(true);
    act(() => {
      host.dispatchEvent(pointer("pointerdown", { x: 108 }));
      host.dispatchEvent(pointer("pointermove", { x: 158 }));
      host.dispatchEvent(pointer("pointerup", { x: 158 }));
    });
    expect(onScrub).not.toHaveBeenCalled();
  });
});
