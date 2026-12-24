// @vitest-environment jsdom
import * as React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useDisclosureGroup } from "../showcase/use-disclosure-group";
import { useDragValue } from "../showcase/use-drag-value";
import { usePanZoom } from "../showcase/use-pan-zoom";
import { useRovingIndex } from "../showcase/use-roving-index";

afterEach(cleanup);

const pointer = (
  type: string,
  init: {
    x?: number;
    y?: number;
    id?: number;
    pointerType?: string;
    buttons?: number;
  } = {}
) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: init.x ?? 0,
    clientY: init.y ?? 0,
    pointerId: init.id ?? 1,
    pointerType: init.pointerType ?? "mouse",
    button: 0,
    // Held through a press, as a browser reports it; none after the release.
    buttons:
      init.buttons ??
      (type === "pointerup" || type === "pointercancel" ? 0 : 1),
  });

describe("useRovingIndex", () => {
  function Listbox({ loop = false }: { loop?: boolean }) {
    const roving = useRovingIndex({ count: 3, loop, label: "Projects" });
    return (
      <ul {...roving.getContainerProps()}>
        {["A", "B", "C"].map((name, i) => (
          <li key={name} {...roving.getItemProps(i)}>
            {name}
          </li>
        ))}
      </ul>
    );
  }

  it("is one tab stop moved by arrows, Home and End", () => {
    render(<Listbox />);
    const list = screen.getByRole("listbox", { name: "Projects" });
    const [a, b, c] = screen.getAllByRole("option");
    expect(a).toHaveProperty("tabIndex", 0);
    expect(b).toHaveProperty("tabIndex", -1);

    fireEvent.keyDown(list, { key: "ArrowRight" });
    expect(document.activeElement).toBe(b);
    expect(b?.getAttribute("aria-selected")).toBe("true");
    expect(a).toHaveProperty("tabIndex", -1);

    fireEvent.keyDown(list, { key: "End" });
    expect(document.activeElement).toBe(c);
    fireEvent.keyDown(list, { key: "ArrowRight" });
    expect(document.activeElement).toBe(c);
    fireEvent.keyDown(list, { key: "Home" });
    expect(document.activeElement).toBe(a);
    fireEvent.keyDown(list, { key: "ArrowDown" });
    expect(document.activeElement).toBe(a);
  });

  it("wraps when looping", () => {
    render(<Listbox loop />);
    const list = screen.getByRole("listbox");
    fireEvent.keyDown(list, { key: "ArrowLeft" });
    expect(document.activeElement?.textContent).toBe("C");
  });

  it("labels carousel slides", () => {
    function Carousel() {
      const roving = useRovingIndex({
        count: 2,
        role: "carousel",
        label: "Work",
      });
      return (
        <div {...roving.getContainerProps()}>
          <div {...roving.getItemProps(0)}>One</div>
          <div {...roving.getItemProps(1)}>Two</div>
        </div>
      );
    }
    render(<Carousel />);
    const region = screen.getByRole("region", { name: "Work" });
    expect(region.getAttribute("aria-roledescription")).toBe("carousel");
    const slide = screen.getByRole("group", { name: "1 of 2" });
    expect(slide.getAttribute("aria-roledescription")).toBe("slide");
    expect(slide.getAttribute("aria-current")).toBe("true");
  });
});

describe("useDisclosureGroup", () => {
  function Drawers({
    multiple = false,
    closedAs,
  }: {
    multiple?: boolean;
    closedAs?: "inert";
  }) {
    const group = useDisclosureGroup({ multiple, closedAs });
    return (
      <>
        {["one", "two"].map((id) => (
          <div key={id}>
            <button {...group.getTriggerProps(id)}>{id}</button>
            <div {...group.getPanelProps(id)}>
              <a href={`#${id}`}>inside {id}</a>
            </div>
          </div>
        ))}
      </>
    );
  }

  it("opens one at a time and links trigger and panel", () => {
    render(<Drawers />);
    const one = screen.getByRole("button", { name: "one" });
    const two = screen.getByRole("button", { name: "two" });
    expect(one.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(one);
    expect(one.getAttribute("aria-expanded")).toBe("true");
    const panel = screen.getByRole("region", { name: "one" });
    expect(one.getAttribute("aria-controls")).toBe(panel.id);
    fireEvent.click(two);
    expect(one.getAttribute("aria-expanded")).toBe("false");
    expect(two.getAttribute("aria-expanded")).toBe("true");
    expect(panel.hidden).toBe(true);
  });

  it("allows several open and closes on Escape, returning focus", () => {
    render(<Drawers multiple />);
    const one = screen.getByRole("button", { name: "one" });
    fireEvent.click(one);
    fireEvent.click(screen.getByRole("button", { name: "two" }));
    expect(screen.getAllByRole("region")).toHaveLength(2);
    const link = screen.getByText("inside one");
    link.focus();
    fireEvent.keyDown(link, { key: "Escape" });
    expect(one.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(one);
  });

  it("can keep closed panels rendered but inert", () => {
    render(<Drawers closedAs="inert" />);
    const panel = document.getElementById(
      screen
        .getByRole("button", { name: "one" })
        .getAttribute("aria-controls") ?? ""
    );
    expect(panel?.hidden).toBe(false);
    expect(panel?.hasAttribute("inert")).toBe(true);
  });
});

describe("useDragValue", () => {
  function Dial({ onChange }: { onChange?: (value: number) => void }) {
    const drag = useDragValue({
      min: 0,
      max: 100,
      span: 100,
      defaultValue: 50,
      onChange,
    });
    return (
      <div>
        <input aria-label="Year" {...drag.inputProps} />
        <button type="button" ref={drag.surfaceRef} data-testid="surface">
          {drag.value}
        </button>
      </div>
    );
  }

  it("is a native range input underneath", () => {
    render(<Dial />);
    const input = screen.getByRole("slider", { name: "Year" });
    fireEvent.change(input, { target: { value: "70" } });
    expect(screen.getByTestId("surface").textContent).toBe("70");
  });

  it("drags past the threshold, swallowing the click after", () => {
    const clicked = vi.fn();
    render(<Dial />);
    const surface = screen.getByTestId("surface");
    surface.addEventListener("click", clicked);
    act(() => {
      surface.dispatchEvent(pointer("pointerdown", { x: 0 }));
      surface.dispatchEvent(pointer("pointermove", { x: 20 }));
      surface.dispatchEvent(pointer("pointerup", { x: 20 }));
    });
    expect(surface.textContent).toBe("70");
    fireEvent.click(surface);
    expect(clicked).not.toHaveBeenCalled();
  });

  it("lets the first tap after a finger drag through", () => {
    const clicked = vi.fn();
    render(<Dial />);
    const surface = screen.getByTestId("surface");
    surface.addEventListener("click", clicked);
    const touch = { pointerType: "touch" };
    act(() => {
      surface.dispatchEvent(pointer("pointerdown", { x: 0, ...touch }));
      surface.dispatchEvent(pointer("pointermove", { x: 20, ...touch }));
      surface.dispatchEvent(pointer("pointerup", { x: 20, ...touch }));
    });
    expect(surface.textContent).toBe("70");
    // A finger drag is never followed by a click; the next tap is a real one.
    act(() => {
      surface.dispatchEvent(pointer("pointerdown", { x: 20, ...touch }));
      surface.dispatchEvent(pointer("pointerup", { x: 20, ...touch }));
    });
    fireEvent.click(surface);
    expect(clicked).toHaveBeenCalledOnce();
  });

  it("clears a swallow whose click never came on the next press", () => {
    const clicked = vi.fn();
    render(<Dial />);
    const surface = screen.getByTestId("surface");
    surface.addEventListener("click", clicked);
    act(() => {
      surface.dispatchEvent(pointer("pointerdown", { x: 0 }));
      surface.dispatchEvent(pointer("pointermove", { x: 20 }));
      surface.dispatchEvent(pointer("pointerup", { x: 20 }));
    });
    // The drag's own click landed elsewhere; a fresh tap must still click.
    act(() => {
      surface.dispatchEvent(pointer("pointerdown", { x: 20 }));
      surface.dispatchEvent(pointer("pointerup", { x: 20 }));
    });
    fireEvent.click(surface);
    expect(clicked).toHaveBeenCalledOnce();
  });

  it("never drags on a tap", () => {
    const clicked = vi.fn();
    const changed = vi.fn();
    render(<Dial onChange={changed} />);
    const surface = screen.getByTestId("surface");
    surface.addEventListener("click", clicked);
    act(() => {
      surface.dispatchEvent(pointer("pointerdown", { x: 0 }));
      surface.dispatchEvent(pointer("pointermove", { x: 2 }));
      surface.dispatchEvent(pointer("pointerup", { x: 2 }));
    });
    fireEvent.click(surface);
    expect(changed).not.toHaveBeenCalled();
    expect(clicked).toHaveBeenCalledOnce();
  });

  it("ends a press released off the surface, so the next drag still works", () => {
    const changed = vi.fn();
    render(<Dial onChange={changed} />);
    const surface = screen.getByTestId("surface");
    act(() => {
      // Pressed, left before the first move (so never captured), released elsewhere.
      surface.dispatchEvent(pointer("pointerdown", { x: 0 }));
      document.body.dispatchEvent(pointer("pointerup", { x: 300 }));
      // A hover with no button down is not a drag.
      surface.dispatchEvent(pointer("pointermove", { x: 30 }));
    });
    expect(changed).not.toHaveBeenCalled();
    act(() => {
      surface.dispatchEvent(pointer("pointerdown", { x: 0 }));
      surface.dispatchEvent(pointer("pointermove", { x: 20 }));
      surface.dispatchEvent(pointer("pointerup", { x: 20 }));
    });
    expect(surface.textContent).toBe("70");
    act(() => {
      surface.dispatchEvent(pointer("pointerdown", { x: 0 }));
      document.body.dispatchEvent(pointer("pointercancel", { x: 0 }));
      surface.dispatchEvent(pointer("pointerdown", { x: 0 }));
      surface.dispatchEvent(pointer("pointermove", { x: -10 }));
      surface.dispatchEvent(pointer("pointerup", { x: -10 }));
    });
    expect(surface.textContent).toBe("60");
  });

  it("never starts a text selection or a native drag on the surface", () => {
    render(<Dial />);
    const surface = screen.getByTestId("surface");
    expect(surface.style.userSelect).toBe("none");
    const drag = new Event("dragstart", { bubbles: true, cancelable: true });
    surface.dispatchEvent(drag);
    expect(drag.defaultPrevented).toBe(true);
  });

  it("treats a move with no button held as a lost release", () => {
    const changed = vi.fn();
    render(<Dial onChange={changed} />);
    const surface = screen.getByTestId("surface");
    act(() => {
      surface.dispatchEvent(pointer("pointerdown", { x: 0 }));
      surface.dispatchEvent(pointer("pointermove", { x: 10 }));
    });
    expect(changed).toHaveBeenLastCalledWith(60);
    changed.mockClear();
    act(() => {
      surface.dispatchEvent(pointer("pointermove", { x: 20, buttons: 0 }));
      surface.dispatchEvent(pointer("pointermove", { x: 40 }));
    });
    expect(changed).not.toHaveBeenCalled();
    // A lost release swallows no later click.
    const clicked = vi.fn();
    surface.addEventListener("click", clicked);
    fireEvent.click(surface);
    expect(clicked).toHaveBeenCalledOnce();
  });

  it("follows a held press off the surface, and selects no page text meanwhile", () => {
    const changed = vi.fn();
    render(<Dial onChange={changed} />);
    const surface = screen.getByTestId("surface");
    const root = document.documentElement;
    act(() => {
      surface.dispatchEvent(pointer("pointerdown", { x: 0 }));
    });
    expect(root.style.userSelect).toBe("none");
    act(() => {
      document.body.dispatchEvent(pointer("pointermove", { x: 30 }));
      document.body.dispatchEvent(pointer("pointerup", { x: 30 }));
    });
    expect(changed).toHaveBeenLastCalledWith(80);
    expect(root.style.userSelect).toBe("");
  });

  it("leaves a vertical finger swipe to the page", () => {
    const changed = vi.fn();
    const { unmount } = render(<Dial onChange={changed} />);
    const surface = screen.getByTestId("surface");
    expect(surface.style.touchAction).toBe("pan-y");
    act(() => {
      surface.dispatchEvent(
        pointer("pointerdown", { y: 0, pointerType: "touch" })
      );
      surface.dispatchEvent(
        pointer("pointermove", { y: 40, pointerType: "touch" })
      );
      surface.dispatchEvent(
        pointer("pointermove", { x: 40, y: 40, pointerType: "touch" })
      );
    });
    expect(changed).not.toHaveBeenCalled();
    unmount();
    expect(surface.style.touchAction).toBe("");
  });
});

describe("usePanZoom", () => {
  function Canvas({
    onChange,
  }: {
    onChange?: (t: { x: number; y: number; scale: number }) => void;
  }) {
    const pz = usePanZoom({
      bounds: { minX: -100, maxX: 100, minY: -100, maxY: 100 },
      keyStep: 60,
      onChange,
    });
    return (
      <div
        ref={pz.viewportRef}
        {...pz.viewportProps}
        aria-label="Map"
        role="application"
      >
        <div ref={pz.contentRef} data-testid="content" />
      </div>
    );
  }

  it("pans with arrow keys inside bounds, zooms with + and resets with 0", () => {
    render(<Canvas />);
    const viewport = screen.getByRole("application", { name: "Map" });
    const content = screen.getByTestId("content");
    fireEvent.keyDown(viewport, { key: "ArrowLeft" });
    expect(content.style.transform).toBe("translate3d(60px, 0px, 0) scale(1)");
    fireEvent.keyDown(viewport, { key: "ArrowLeft" });
    expect(content.style.transform).toBe("translate3d(100px, 0px, 0) scale(1)");
    fireEvent.keyDown(viewport, { key: "0" });
    expect(content.style.transform).toBe("translate3d(0px, 0px, 0) scale(1)");
    fireEvent.keyDown(viewport, { key: "+" });
    expect(content.style.transform).toContain("scale(1.25)");
  });

  it("drags to pan and swallows the click after a drag", () => {
    const clicked = vi.fn();
    render(<Canvas />);
    const viewport = screen.getByRole("application");
    viewport.addEventListener("click", clicked);
    act(() => {
      viewport.dispatchEvent(pointer("pointerdown", { x: 10, y: 10 }));
      viewport.dispatchEvent(pointer("pointermove", { x: 30, y: 25 }));
      viewport.dispatchEvent(pointer("pointerup", { x: 30, y: 25 }));
    });
    expect(screen.getByTestId("content").style.transform).toBe(
      "translate3d(20px, 15px, 0) scale(1)"
    );
    fireEvent.click(viewport);
    expect(clicked).not.toHaveBeenCalled();
  });

  it("never swallows the next tap after a touch drag, even one a child stops", () => {
    const tapped = vi.fn();
    function Pinned() {
      const pz = usePanZoom({
        bounds: { minX: -100, maxX: 100, minY: -100, maxY: 100 },
      });
      return (
        <div ref={pz.viewportRef} {...pz.viewportProps} role="application">
          <div ref={pz.contentRef} />
          <a
            href="#det"
            onClick={(event) => {
              event.preventDefault();
              tapped();
            }}
          >
            Pin
          </a>
        </div>
      );
    }
    render(<Pinned />);
    const viewport = screen.getByRole("application");
    const pin = screen.getByRole("link", { name: "Pin" });
    // Native, as a pin layer does it: React's own handler would run only
    // after the event had already bubbled through the viewport.
    pin.addEventListener("pointerdown", (event) => event.stopPropagation());
    const touch = { pointerType: "touch" };
    act(() => {
      viewport.dispatchEvent(pointer("pointerdown", { ...touch, x: 10 }));
      viewport.dispatchEvent(pointer("pointermove", { ...touch, x: 40 }));
      viewport.dispatchEvent(pointer("pointerup", { ...touch, x: 40 }));
      // No click follows a touch drag. The next tap lands on the pin, whose
      // pointerdown never reaches the viewport's bubble listener.
      pin.dispatchEvent(pointer("pointerdown", { ...touch, x: 40 }));
      pin.dispatchEvent(pointer("pointerup", { ...touch, x: 40 }));
    });
    fireEvent.click(pin);
    expect(tapped).toHaveBeenCalledOnce();
  });

  it("lets a click or tap on a link inside reach the link: no capture on pointerdown", () => {
    const capture = vi.fn();
    Object.defineProperty(Element.prototype, "setPointerCapture", {
      value: capture,
      configurable: true,
      writable: true,
    });
    const opened = vi.fn();
    function Linked() {
      const pz = usePanZoom({
        bounds: { minX: -100, maxX: 100, minY: -100, maxY: 100 },
      });
      return (
        <div ref={pz.viewportRef} {...pz.viewportProps} role="application">
          <div ref={pz.contentRef}>
            <a
              href="#station"
              onClick={(event) => {
                event.preventDefault();
                opened();
              }}
            >
              Station
            </a>
          </div>
        </div>
      );
    }
    try {
      render(<Linked />);
      const link = screen.getByRole("link", { name: "Station" });
      // A mouse jitters a pixel within a click, a finger a few px within a tap.
      const taps: { pointerType: string; x: number }[] = [
        { pointerType: "mouse", x: 11 },
        { pointerType: "touch", x: 16 },
      ];
      for (const { pointerType, x } of taps) {
        act(() => {
          link.dispatchEvent(pointer("pointerdown", { x: 10, pointerType }));
          link.dispatchEvent(pointer("pointermove", { x, pointerType }));
          link.dispatchEvent(pointer("pointerup", { x, pointerType }));
        });
        // Capturing at pointerdown retargets the click to the viewport.
        expect(capture).not.toHaveBeenCalled();
        fireEvent.click(link);
      }
      expect(opened).toHaveBeenCalledTimes(2);
      // A real pan captures, once it moves.
      act(() => {
        link.dispatchEvent(pointer("pointerdown", { x: 10 }));
        document.body.dispatchEvent(pointer("pointermove", { x: 40 }));
      });
      expect(capture).toHaveBeenCalledOnce();
      act(() => {
        document.body.dispatchEvent(pointer("pointerup", { x: 40 }));
      });
    } finally {
      Reflect.deleteProperty(Element.prototype, "setPointerCapture");
    }
  });

  it("ends a press released off the viewport, or whose release was lost", () => {
    const changed = vi.fn();
    render(<Canvas onChange={changed} />);
    const viewport = screen.getByRole("application");
    act(() => {
      viewport.dispatchEvent(pointer("pointerdown", { x: 0 }));
      document.body.dispatchEvent(pointer("pointerup", { x: 300 }));
    });
    changed.mockClear();
    act(() => {
      viewport.dispatchEvent(pointer("pointermove", { x: 30, buttons: 0 }));
    });
    expect(changed).not.toHaveBeenCalled();
    act(() => {
      viewport.dispatchEvent(pointer("pointerdown", { x: 0 }));
      // The release never arrived: a move with no button held ends it.
      viewport.dispatchEvent(pointer("pointermove", { x: 30, buttons: 0 }));
      viewport.dispatchEvent(pointer("pointermove", { x: 60, buttons: 0 }));
    });
    expect(changed).not.toHaveBeenCalled();
    act(() => {
      viewport.dispatchEvent(pointer("pointerdown", { x: 0 }));
      viewport.dispatchEvent(pointer("pointermove", { x: 20 }));
      viewport.dispatchEvent(pointer("pointerup", { x: 20 }));
    });
    expect(screen.getByTestId("content").style.transform).toBe(
      "translate3d(20px, 0px, 0) scale(1)"
    );
  });

  it("never starts a text selection or a native drag on the viewport", () => {
    render(<Canvas />);
    const viewport = screen.getByRole("application");
    expect(viewport.style.userSelect).toBe("none");
    const drag = new Event("dragstart", { bubbles: true, cancelable: true });
    viewport.dispatchEvent(drag);
    expect(drag.defaultPrevented).toBe(true);
  });

  it("zooms on Ctrl+wheel only, leaving a plain wheel to scroll the page", () => {
    const changed = vi.fn<(t: { scale: number }) => void>();
    render(<Canvas onChange={changed} />);
    const viewport = screen.getByRole("application");
    changed.mockClear();
    const plain = new WheelEvent("wheel", {
      deltaY: 100,
      cancelable: true,
      bubbles: true,
    });
    viewport.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    expect(changed).not.toHaveBeenCalled();
    const pinch = new WheelEvent("wheel", {
      deltaY: -100,
      ctrlKey: true,
      cancelable: true,
      bubbles: true,
    });
    viewport.dispatchEvent(pinch);
    expect(pinch.defaultPrevented).toBe(true);
    expect(changed).toHaveBeenCalled();
    expect(changed.mock.lastCall?.[0].scale).toBeGreaterThan(1);
  });
});
