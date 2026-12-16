// @vitest-environment jsdom
import * as React from "react";
import { CopyEmail as Calibre } from "@/flavors/calibre/components/site/copy-email";
import { CopyEmail as Darkroom } from "@/flavors/darkroom/components/site/copy-email";
import { CopyEmail as DrawingSet } from "@/flavors/drawing-set/components/site/copy-email";
import { CopyEmail as Jacquard } from "@/flavors/jacquard/components/site/copy-email";
import { CopyEmail as Maquette } from "@/flavors/maquette/components/site/copy-email";
import { CopyEmail as Mission } from "@/flavors/mission/components/site/copy-email";
import { CopyEmail as Press } from "@/flavors/press/components/site/copy-email";
import { CopyEmail as Survey } from "@/flavors/survey/components/site/copy-email";
import { CopyEmail as Timetable } from "@/flavors/timetable/components/site/copy-email";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** The footer and about page copy button of every edition that has one in `components/site`. */
const BUTTONS: [string, (props: { email: string }) => React.ReactNode][] = [
  ["calibre", Calibre],
  ["darkroom", Darkroom],
  ["drawing-set", DrawingSet],
  ["jacquard", Jacquard],
  ["maquette", Maquette],
  ["mission", Mission],
  ["press", Press],
  ["survey", Survey],
  ["timetable", Timetable],
];

beforeEach(() => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn(() => Promise.resolve()) },
  });
});

afterEach(cleanup);

describe.each(BUTTONS)("%s copy email", (_, CopyEmail) => {
  // The confirmation is announced by a status beside the button: inside it,
  // the live text joins the name ("Copy email Copied") while it shows.
  it("keeps its name while the copy is confirmed", async () => {
    render(<CopyEmail email="someone@example.com" />);
    const button = screen.getByRole("button", { name: "Copy email" });
    fireEvent.click(button);
    const status = await screen.findByRole("status");
    await vi.waitFor(() => expect(status.textContent).toBe("Copied"));
    expect(button.contains(status)).toBe(false);
    expect(screen.getByRole("button", { name: "Copy email" })).toBe(button);
  });
});
