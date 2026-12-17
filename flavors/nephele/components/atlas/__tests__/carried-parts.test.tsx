// @vitest-environment jsdom
import { CarriedParts } from "@/flavors/nephele/components/atlas/carried-parts";
import { carry, setCarry } from "@/flavors/nephele/lib/atlas/carry";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

afterEach(() => {
  cleanup();
  setCarry(0, 0, 0);
});

function stage() {
  const { container } = render(
    <div className="nf-stage">
      <CarriedParts />
    </div>
  );
  const el = container.firstElementChild;
  if (!(el instanceof HTMLElement)) throw new Error("no stage");
  return el;
}

describe("the carried parts", () => {
  it("puts the wind's carry on the stage in steps, and nothing at rest", () => {
    const el = stage();
    expect(el.style.getPropertyValue("--nf-drift")).toBe("");
    setCarry(0.0123, -0.02, 0.004);
    expect(el.style.getPropertyValue("--nf-drift")).toBe("0.0124");
    expect(el.style.getPropertyValue("--nf-shear")).toBe("-0.0200");
    expect(el.style.getPropertyValue("--nf-lift")).toBe("0.0040");
    // Past the farthest step it holds at the edge.
    setCarry(1, 0, 0);
    expect(el.style.getPropertyValue("--nf-drift")).toBe("0.0800");
    setCarry(0, 0, 0);
    expect(el.style.getPropertyValue("--nf-drift")).toBe("0.0000");
    expect(carry).toEqual({ drift: 0, shear: 0, lift: 0 });
  });

  it("writes only when a value moves by a step", () => {
    const el = stage();
    const writes: string[] = [];
    const set = el.style.setProperty.bind(el.style);
    el.style.setProperty = (name: string, value: string | null) => {
      writes.push(name);
      set(name, value);
    };
    setCarry(0.01, 0, 0);
    setCarry(0.01001, 0, 0);
    setCarry(0.01002, 0, 0);
    expect(writes).toEqual(["--nf-drift"]);
  });

  it("leaves the stage clean when it goes", () => {
    const el = stage();
    setCarry(0.01, 0.01, 0.01);
    cleanup();
    expect(el.getAttribute("style") ?? "").toBe("");
  });
});
