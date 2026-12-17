// @vitest-environment jsdom
import { SheetHover } from "@/flavors/ebru/components/book/sheet-hover";
import { pageHover, setPageHover } from "@/flavors/ebru/lib/marbling/hover";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  cleanup();
  setPageHover(-1);
});

function Page({ id }: { id: string }) {
  return (
    <div data-page={id}>
      <a href="#a" className="eb-plate-link" data-scene-item="sheet:0">
        <span>Alpha</span>
      </a>
      <a href="#b" className="eb-plate-link" data-scene-item="sheet:1">
        Beta
      </a>
      <span className="eb-mark" data-scene-item="sheet:0" />
      <span className="eb-mark" data-scene-item="sheet:1" />
      <span className="eb-mark" data-scene-item="sheet:1" />
      <SheetHover />
    </div>
  );
}

const marked = () => document.querySelectorAll(".eb-mark[data-hover]");

describe("the page's hover", () => {
  it("marks a sample's sheet on pointer and keyboard, and clears it on leaving", () => {
    const { container } = render(<Page id="one" />);
    const links = container.querySelectorAll("a");
    const beta = links[1];
    const alpha = links[0];
    if (!alpha || !beta) throw new Error("no samples");
    fireEvent.pointerOver(beta);
    expect(marked()).toHaveLength(2);
    expect(pageHover()).toBe(1);
    // Moving inside the sample keeps it.
    const inner = alpha.querySelector("span");
    fireEvent.pointerOver(alpha);
    fireEvent.pointerOut(alpha, { relatedTarget: inner });
    expect(pageHover()).toBe(0);
    fireEvent.pointerOut(alpha);
    expect(marked()).toHaveLength(0);
    expect(pageHover()).toBe(-1);
    fireEvent.focusIn(beta);
    expect(pageHover()).toBe(1);
  });

  it("ignores a finger's pointerover: touch selects by focus", () => {
    const { container } = render(<Page id="touch" />);
    const alpha = container.querySelector("a");
    if (!alpha) throw new Error("no sample");
    fireEvent.pointerOver(alpha, { pointerType: "touch" });
    expect(marked()).toHaveLength(0);
    expect(pageHover()).toBe(-1);
  });

  it("on a touch first device hears hover only once a mouse has moved", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));
    try {
      const { container } = render(<Page id="tablet" />);
      const [alpha, beta] = container.querySelectorAll("a");
      if (!alpha || !beta) throw new Error("no samples");
      fireEvent.pointerOver(alpha, { pointerType: "mouse" });
      expect(pageHover()).toBe(-1);
      fireEvent.pointerMove(alpha, {
        pointerType: "mouse",
        movementX: 3,
        movementY: 1,
      });
      expect(pageHover()).toBe(0);
      fireEvent.pointerOver(beta, { pointerType: "mouse" });
      expect(pageHover()).toBe(1);
      // A finger again: hover is not heard until the mouse moves.
      fireEvent.pointerDown(beta, { pointerType: "touch" });
      fireEvent.pointerOut(beta, { pointerType: "mouse" });
      fireEvent.pointerOver(alpha, { pointerType: "mouse" });
      expect(pageHover()).toBe(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("lets the arriving page keep its marks when the going page unmounts after it", () => {
    const going = render(<Page id="old" />);
    const arriving = render(<Page id="new" />);
    const beta = arriving.container.querySelectorAll("a")[1];
    if (!beta) throw new Error("no sample");
    fireEvent.focusIn(beta);
    const own = arriving.container.querySelectorAll(".eb-mark[data-hover]");
    expect(own).toHaveLength(2);
    going.unmount();
    expect(
      arriving.container.querySelectorAll(".eb-mark[data-hover]")
    ).toHaveLength(2);
    expect(pageHover()).toBe(1);
    arriving.unmount();
    expect(pageHover()).toBe(-1);
  });
});

describe("a navigation that lands mid-gesture", () => {
  it("keeps the marks the going page made on the arriving page's nodes", () => {
    const going = render(<Page id="old" />);
    // The arriving page's nodes are in the document before its effect runs,
    // and the visitor focuses a sample at that moment.
    const shell = document.createElement("div");
    shell.innerHTML =
      '<a href="#n" class="eb-plate-link" data-scene-item="sheet:1">New</a>';
    document.body.append(shell);
    const link = shell.querySelector("a");
    if (!link) throw new Error("no sample");
    link.focus();
    expect(pageHover()).toBe(1);
    const arriving = render(<Page id="new" />);
    going.unmount();
    // The arriving page took the focus over, and the going page left it.
    expect(pageHover()).toBe(1);
    expect(
      arriving.container.querySelectorAll(".eb-mark[data-hover]")
    ).toHaveLength(2);
    shell.remove();
  });
});
