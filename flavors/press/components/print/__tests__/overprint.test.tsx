// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Overprint } from "../overprint";

afterEach(cleanup);

describe("Overprint", () => {
  it("puts a plain title in the DOM text once; the pink plate is drawn by CSS", () => {
    const { container } = render(<Overprint as="h1">Projects</Overprint>);
    const h1 = container.querySelector("h1");
    expect(h1?.textContent).toBe("Projects");
    const pink = container.querySelector(".p1");
    expect(pink?.getAttribute("aria-hidden")).toBe("true");
    expect(pink?.getAttribute("data-text")).toBe("Projects");
  });

  it("keeps markup on both plates when the title is not a string", () => {
    const { container } = render(
      <Overprint>
        <em>Lipi</em>
      </Overprint>
    );
    expect(container.querySelectorAll("em")).toHaveLength(2);
    expect(container.querySelector(".p1")?.getAttribute("aria-hidden")).toBe(
      "true"
    );
  });
});
