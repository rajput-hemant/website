// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { KineticHeading } from "../kinetic-heading";

beforeEach(() => {
  // jsdom has no matchMedia; a coarse pointer keeps the wave off.
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (media: string) => ({ matches: false, media }),
  });
});
afterEach(cleanup);

describe("KineticHeading", () => {
  it("names the heading with plain text, one space between lines", () => {
    render(<KineticHeading lines={[{ text: "Hemant" }, { text: "Rajput" }]} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Hemant Rajput" })
    ).toBeTruthy();
  });

  it("paints one hidden span per letter and keeps words unbroken", () => {
    const { container } = render(
      <KineticHeading as="h2" lines={[{ text: "Two words" }]} />
    );
    const painted = container.querySelector("[aria-hidden]");
    expect(painted?.querySelectorAll(".wave-letter")).toHaveLength(8);
    expect(painted?.querySelectorAll(".whitespace-nowrap")).toHaveLength(2);
  });
});
