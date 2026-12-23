// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { swayTarget, useHoverSway } from "../hover-sway";

function Swaying() {
  useHoverSway();
  return (
    <>
      <a href="/a" className="eq-neighbour">
        <span className="eq-neighbour-mark" data-testid="mark" />
        <span data-testid="name">Next</span>
      </a>
      <a href="/b" className="eq-tag-link" data-testid="tag">
        Tag
      </a>
      <p data-testid="still">Still</p>
    </>
  );
}

/** An animation event as the browser fires one; jsdom has no constructor. */
function animationEnd(target: Element, name: string) {
  const event = new Event("animationend", { bubbles: true });
  Object.defineProperty(event, "animationName", { value: name });
  target.dispatchEvent(event);
}

beforeEach(() => {
  document.documentElement.dataset.motion = "on";
});
afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.motion;
});

describe("hover sway", () => {
  it("finds the part that hangs, or the thing itself", () => {
    render(<Swaying />);
    expect(swayTarget(screen.getByTestId("name"))?.hung).toBe(
      screen.getByTestId("mark")
    );
    expect(swayTarget(screen.getByTestId("tag"))?.hung).toBe(
      screen.getByTestId("tag")
    );
    expect(swayTarget(screen.getByTestId("still"))).toBeNull();
  });

  it("starts a swing on hover and lets it run out after the pointer leaves", () => {
    render(<Swaying />);
    const mark = screen.getByTestId("mark");
    fireEvent.pointerOver(screen.getByTestId("name"));
    expect(mark.hasAttribute("data-sway")).toBe(true);
    // Leaving does not cut it short: only the swing's own end does.
    fireEvent.pointerOut(screen.getByTestId("name"));
    expect(mark.hasAttribute("data-sway")).toBe(true);
    animationEnd(mark, "eq-other");
    expect(mark.hasAttribute("data-sway")).toBe(true);
    animationEnd(mark, "eq-sway");
    expect(mark.hasAttribute("data-sway")).toBe(false);
  });

  it("does not restart on a move within the same thing", () => {
    render(<Swaying />);
    const mark = screen.getByTestId("mark");
    fireEvent.pointerOver(screen.getByTestId("name"), {
      relatedTarget: mark,
    });
    expect(mark.hasAttribute("data-sway")).toBe(false);
  });

  it("swings on keyboard focus too", () => {
    render(<Swaying />);
    fireEvent.focusIn(screen.getByTestId("tag"));
    expect(screen.getByTestId("tag").hasAttribute("data-sway")).toBe(true);
  });

  it("sets nothing with motion off", () => {
    document.documentElement.dataset.motion = "off";
    render(<Swaying />);
    fireEvent.pointerOver(screen.getByTestId("tag"));
    expect(screen.getByTestId("tag").hasAttribute("data-sway")).toBe(false);
  });
});
