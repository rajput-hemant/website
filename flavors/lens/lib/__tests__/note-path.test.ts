import { describe, expect, it } from "vitest";

import type { ChatReply } from "@/lib/data/types";

import {
  clampPos,
  posByDrag,
  sayAnswered,
  sayDraft,
  sayOpen,
  stationAt,
  stationAtX,
  stationByKey,
  stationNear,
  tallyNotes,
} from "../note-path";

const reply = (by: "owner" | "visitor"): ChatReply => ({
  key: by,
  by,
  body: "Thanks",
  createdAt: "2026-03-02T10:00:00Z",
  status: "published",
});

describe("the note along the bench", () => {
  it("keeps to the four stations", () => {
    expect(clampPos(-1)).toBe(0);
    expect(clampPos(7)).toBe(3);
    expect(clampPos(Number.NaN)).toBe(0);
    expect(stationNear(1.49)).toBe(1);
    expect(stationNear(2.5)).toBe(3);
  });

  it("stands each station in the middle of its quarter", () => {
    expect(stationAt(0)).toBe(0.125);
    expect(stationAt(3)).toBe(0.875);
  });

  it("carries the note a station for each quarter dragged", () => {
    expect(posByDrag(0, 250, 1000)).toBe(1);
    expect(posByDrag(2, -125, 1000)).toBe(1.5);
    expect(posByDrag(1, 9999, 1000)).toBe(3);
    expect(posByDrag(1, 100, 0)).toBe(1);
  });

  it("picks the station under a tap", () => {
    expect(stationAtX(10, 1000)).toBe(0);
    expect(stationAtX(600, 1000)).toBe(2);
    expect(stationAtX(1000, 1000)).toBe(3);
    expect(stationAtX(5, 0)).toBe(0);
  });

  it("sends Home and End to the ends", () => {
    expect(stationByKey("Home")).toBe(0);
    expect(stationByKey("End")).toBe(3);
    expect(stationByKey("ArrowLeft")).toBeNull();
  });
});

describe("the notes from the page", () => {
  it("counts answers only from the owner, and never invents a question", () => {
    const tally = tallyNotes(
      [
        { replies: [reply("owner")] },
        { replies: [reply("visitor")] },
        { replies: [] },
      ],
      3
    );
    expect(tally).toEqual({ total: 3, shown: 3, answered: 1 });
    expect(sayAnswered(tally)).toBe("1 of the 3 questions answered so far.");
    expect(sayOpen(tally)).toBe("3 questions in the open.");
    expect(sayAnswered(tallyNotes([{ replies: [] }], 40))).toBe(
      "0 of the latest 1 question answered so far."
    );
  });

  it("is whole with no questions at all", () => {
    const empty = tallyNotes([], 0);
    expect(sayAnswered(empty)).toBe("None asked yet, so none answered.");
    expect(sayOpen(empty)).toBe(
      "Nothing in the open yet. The first could be yours."
    );
  });

  it("reads the draft against the form's limits", () => {
    expect(sayDraft(0, 10, 1000)).toBe("Nothing on the slip yet.");
    expect(sayDraft(4, 10, 1000)).toBe("4 on the slip; 6 more to send.");
    expect(sayDraft(30, 10, 1000)).toBe("30 on the slip; ready to send.");
    expect(sayDraft(1004, 10, 1000)).toBe("1004 on the slip; 4 over.");
  });
});
