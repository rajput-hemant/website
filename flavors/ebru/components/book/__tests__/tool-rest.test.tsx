// @vitest-environment jsdom
import { ToolRest } from "@/flavors/ebru/components/book/tool-rest";
import { heldTool, holdTool } from "@/flavors/ebru/lib/marbling/hand";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/scene/tier", () => ({ detectTier: () => 2 }));

const root = document.documentElement;

afterEach(() => {
  cleanup();
  holdTool("hand");
  delete root.dataset.ebBath;
  delete root.dataset.ebStill;
  delete root.dataset.motion;
});

/** Sets a mark on <html> and lets the rest hear it. */
const mark = async (key: string, value: string) => {
  await act(async () => {
    root.dataset[key] = value;
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
};

describe("the tool rest", () => {
  it("takes a tool while the bath is made ready, and keeps it in hand when the bath arrives", async () => {
    root.dataset.motion = "on";
    const { container } = render(<ToolRest />);
    const rail = container.querySelector(".eb-rest-rail");
    // Waiting: not live, not kept, and not inert.
    expect(container.querySelector("[data-rest-live]")).toBeNull();
    expect(container.querySelector("[data-rest-kept]")).toBeNull();
    expect(rail?.hasAttribute("inert")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Stylus" }));
    expect(heldTool()).toBe("stylus");
    // The use waits for the bath, like the tool.
    expect(screen.getByRole("button", { name: "Draw a line" })).toBeTruthy();
    await mark("ebBath", "");
    expect(container.querySelector("[data-rest-live]")).not.toBeNull();
    expect(heldTool()).toBe("stylus");
  });

  it("puts the tool back, and goes inert, when the bath is kept still", async () => {
    root.dataset.motion = "on";
    root.dataset.ebBath = "";
    const { container } = render(<ToolRest />);
    fireEvent.click(screen.getByRole("button", { name: "Comb" }));
    expect(heldTool()).toBe("comb");
    await mark("ebStill", "");
    expect(heldTool()).toBe("hand");
    expect(
      container.querySelector(".eb-rest-rail")?.hasAttribute("inert")
    ).toBe(true);
    expect(container.querySelector("[data-rest-kept]")).not.toBeNull();
  });

  it("carries both sentences, so the page's marks choose one before it is live", () => {
    render(<ToolRest />);
    expect(document.querySelector(".eb-rest-says-live")?.textContent).toContain(
      "Pick up a tool"
    );
    expect(document.querySelector(".eb-rest-says-kept")?.textContent).toBe(
      "The tools rest by the bath while it is kept still."
    );
  });
});
