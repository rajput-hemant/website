// @vitest-environment jsdom

import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ProofTools } from "../proof-tools";

afterEach(cleanup);

function proof() {
  return render(
    <section data-separations>
      {["p1", "p2", "both", "stamp"].map((value) => (
        <input
          key={value}
          type="radio"
          name="plate"
          value={value}
          aria-label={value}
          defaultChecked={value === "both"}
        />
      ))}
      <ProofTools />
    </section>
  );
}

const checked = (container: HTMLElement) =>
  container.querySelector<HTMLInputElement>('input[name="plate"]:checked')
    ?.value;

describe("ProofTools keys", () => {
  it("picks a plate with a number key, even straight after load", () => {
    const { container } = proof();
    fireEvent.keyDown(document.body, { key: "2" });
    expect(checked(container)).toBe("p2");
    fireEvent.keyDown(document.body, { key: "4" });
    expect(checked(container)).toBe("stamp");
  });

  it("leaves g then a number to the sheet jump", () => {
    const { container } = proof();
    fireEvent.keyDown(document.body, { key: "g" });
    fireEvent.keyDown(document.body, { key: "1" });
    expect(checked(container)).toBe("both");
  });
});

function sheet() {
  return render(
    <section data-separations>
      <div data-proof>
        <div data-scene-view="press-plates" id="plates" />
        <span data-fact="Cyan 100%">patch</span>
      </div>
      <ProofTools />
    </section>
  );
}

describe("ProofTools loupe", () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("magnifies a copy that the scene cannot track", () => {
    const { container, getByRole } = sheet();
    fireEvent.click(getByRole("button", { name: /loupe/i }));
    const lens = container.querySelector("[data-lens]");
    expect(lens).not.toBeNull();
    expect(lens?.querySelector("[data-scene-view]")).toBeNull();
    expect(lens?.querySelector("[id]")).toBeNull();
    expect(container.querySelectorAll("[data-scene-view]")).toHaveLength(1);
  });

  it("puts the lens away on Escape from anywhere and refocuses the button", () => {
    const { container, getByRole } = sheet();
    const button = getByRole("button", { name: /loupe/i });
    fireEvent.click(button);
    document.body.focus();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(container.querySelector("[data-lens]")).toBeNull();
    expect(document.activeElement).toBe(button);
  });
});
