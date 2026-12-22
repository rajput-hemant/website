import { departureBoard } from "@/flavors/timetable/components/site/flap-departure";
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
