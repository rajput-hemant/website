import {
  DEPARTURE_MS,
  departureBoard,
  holdsForFlap,
  QUICK_MS,
} from "@/flavors/timetable/components/site/flap-departure";
import { describe, expect, it } from "vitest";

describe("departureBoard", () => {
  it("reads the link's own label first", () => {
    expect(departureBoard("Lipi|2023|Delayed", "/projects/lipi")).toBe(
      "Lipi|2023|Delayed"
    );
  });

  it("falls back to the destination platform's board", () => {
    expect(departureBoard(null, "/projects")).toBe("PROJECTS|DEPARTURES");
    expect(departureBoard(undefined, "/projects/lipi")).toBe(
      "PROJECTS|DEPARTURES"
    );
  });

  it("gives nothing for a page off the platforms", () => {
    expect(departureBoard(null, "/flavors")).toBeNull();
  });
});

describe("holdsForFlap", () => {
  it("keeps the flap beat short", () => {
    expect(DEPARTURE_MS).toBeLessThanOrEqual(200);
  });

  it("holds a first click for the flap", () => {
    expect(holdsForFlap(10_000, -Infinity, false)).toBe(true);
  });

  it("lets a quick second departure through at once", () => {
    expect(holdsForFlap(10_000, 10_000 - QUICK_MS + 1, false)).toBe(false);
    expect(holdsForFlap(10_000, 10_000 - QUICK_MS, false)).toBe(true);
  });

  it("lets a click through while a departure is pending", () => {
    expect(holdsForFlap(10_000, -Infinity, true)).toBe(false);
  });
});
