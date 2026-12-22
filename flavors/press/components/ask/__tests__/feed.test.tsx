// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Feed } from "../feed";

// A thread reads the data layer; the empty sheet renders none.
vi.mock("../thread", () => ({ Thread: () => null }));

afterEach(cleanup);

describe("Feed, empty", () => {
  it("is a blank corrections sheet with a caret in the margin and a way to the composer", () => {
    const { container } = render(<Feed threads={[]} startNumber={0} />);
    expect(screen.getByText("No queries on the sheet yet.")).toBeTruthy();
    const link = screen.getByRole("link", { name: "Mark the first query" });
    expect(link.getAttribute("href")).toBe("#start");
    // The caret is drawn in the margin, decorative.
    const margin = container.querySelector("[aria-hidden] svg");
    expect(margin).not.toBeNull();
  });
});
