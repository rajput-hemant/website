import {
  clampPos,
  isAnswered,
  posByDrag,
  sayTally,
  stationAtX,
  stationByKey,
  stationNear,
  STEPS,
  tallyLetters,
} from "@/flavors/broadside/lib/letter-run";
import { describe, expect, it } from "vitest";

import type { ChatReply } from "@/lib/data/types";

/** A fixture reply: only who wrote it matters to the tally. */
const reply = (by: ChatReply["by"], key: string): ChatReply => ({
  key,
  by,
  body: "Fixture reply body.",
  createdAt: "2026-01-01T00:00:00.000Z",
  status: "published",
});

describe("the slip's position", () => {
  it("is held between the first and the last station", () => {
    expect(STEPS).toBe(3);
    expect(clampPos(-1)).toBe(0);
    expect(clampPos(9)).toBe(2);
    expect(clampPos(Number.NaN)).toBe(0);
    expect(clampPos(1.25)).toBe(1.25);
  });

  it("settles on the nearest station", () => {
    expect(stationNear(0.49)).toBe(0);
    expect(stationNear(0.5)).toBe(1);
    expect(stationNear(1.6)).toBe(2);
    expect(stationNear(7)).toBe(2);
  });

  it("follows a drag along the bed's travel", () => {
    expect(posByDrag(0, 100, 200)).toBe(1);
    expect(posByDrag(1, -50, 200)).toBe(0.5);
    expect(posByDrag(0, 900, 200)).toBe(2);
    expect(posByDrag(2, -900, 200)).toBe(0);
    // No room to travel: the slip stays where it was.
    expect(posByDrag(1, 40, 0)).toBe(1);
  });

  it("answers a tap by the third of the bed it lands in", () => {
    expect(stationAtX(10, 300)).toBe(0);
    expect(stationAtX(150, 300)).toBe(1);
    expect(stationAtX(299, 300)).toBe(2);
    expect(stationAtX(300, 300)).toBe(2);
    expect(stationAtX(-4, 300)).toBe(0);
    expect(stationAtX(10, 0)).toBe(0);
  });

  it("takes Home and End, and leaves the arrows to the radios", () => {
    expect(stationByKey("Home")).toBe(0);
    expect(stationByKey("End")).toBe(2);
    expect(stationByKey("ArrowRight")).toBeNull();
    expect(stationByKey("a")).toBeNull();
  });
});

describe("the letters on the sheet", () => {
  it("counts a thread as answered only when the owner replied under it", () => {
    expect(isAnswered({ replies: [] })).toBe(false);
    expect(isAnswered({ replies: [reply("visitor", "a")] })).toBe(false);
    expect(
      isAnswered({ replies: [reply("visitor", "a"), reply("owner", "b")] })
    ).toBe(true);
  });

  it("says the sheet is empty with no letters, and invents no figure", () => {
    const tally = tallyLetters([], 0);
    expect(tally).toEqual({ total: 0, shown: 0, answered: 0, awaiting: 0 });
    expect(sayTally(tally)).toBe(
      "No letters on the sheet yet. The first could be yours."
    );
  });

  it("splits the page's letters by the owner's answer", () => {
    const items = [
      { replies: [reply("owner", "a")] },
      { replies: [reply("visitor", "b")] },
      { replies: [] },
    ];
    const tally = tallyLetters(items, 3);
    expect(tally).toEqual({ total: 3, shown: 3, answered: 1, awaiting: 2 });
    expect(sayTally(tally)).toBe(
      "3 letters on the sheet: 1 answered, 2 awaiting an answer."
    );
  });

  it("names the latest when the sheet holds more than the page", () => {
    const tally = tallyLetters([{ replies: [reply("owner", "a")] }], 41);
    expect(sayTally(tally)).toBe(
      "41 letters on the sheet. Of the latest 1: 1 answered, 0 awaiting an answer."
    );
  });

  it("never counts fewer letters than the page carries, and says one letter", () => {
    const tally = tallyLetters([{ replies: [] }], 0);
    expect(tally.total).toBe(1);
    expect(sayTally(tally)).toBe(
      "1 letter on the sheet: 0 answered, 1 awaiting an answer."
    );
  });
});
