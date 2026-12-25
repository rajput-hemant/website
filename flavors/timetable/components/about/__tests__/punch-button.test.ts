import {
  nextPunch,
  PUNCH_HOLES,
} from "@/flavors/timetable/components/about/punch-button";
import { describe, expect, it } from "vitest";

describe("nextPunch", () => {
  it("takes one more hole until the stub is full, then starts a fresh one", () => {
    expect(nextPunch(0)).toBe(1);
    expect(nextPunch(PUNCH_HOLES - 1)).toBe(PUNCH_HOLES);
    expect(nextPunch(PUNCH_HOLES)).toBe(1);
  });
});
