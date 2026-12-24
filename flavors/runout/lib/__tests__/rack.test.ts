import {
  envelopesFor,
  holeByKey,
  HOLES,
  isAnswered,
  sayCount,
  sayMore,
  sortLetters,
  tagCount,
} from "@/flavors/runout/lib/rack";
import { describe, expect, it } from "vitest";

import type { ChatReply } from "@/lib/data/types";

/** Fixture replies and letters: only who answered and the words matter here. */
const reply = (by: ChatReply["by"], key: string): ChatReply => ({
  key,
  by,
  body: "Fixture reply.",
  createdAt: "2026-01-01T00:00:00.000Z",
  status: "published",
});

const letter = (
  slug: string,
  replies: ChatReply[],
  body = `Body of ${slug}.`
) => ({
  slug,
  body,
  replies,
});

describe("the holes", () => {
  it("run in the order a letter passes them", () => {
    expect(HOLES).toEqual(["coupons", "unread", "awaiting", "answered"]);
  });

  it("take Home and End and leave the arrows to the radios", () => {
    expect(holeByKey("Home")).toBe(0);
    expect(holeByKey("End")).toBe(3);
    expect(holeByKey("ArrowLeft")).toBeNull();
  });

  it("draw at most six envelopes, never a negative or fractional one", () => {
    expect(envelopesFor(0)).toBe(0);
    expect(envelopesFor(3)).toBe(3);
    expect(envelopesFor(40)).toBe(6);
    expect(envelopesFor(-2)).toBe(0);
    expect(envelopesFor(2.7)).toBe(2);
    expect(envelopesFor(Number.NaN)).toBe(0);
  });

  it("print their counts in two figures and say them in words", () => {
    expect(tagCount(0)).toBe("00");
    expect(tagCount(7)).toBe("07");
    expect(tagCount(112)).toBe("112");
    expect(sayCount(0)).toBe("empty");
    expect(sayCount(1)).toBe("1 letter");
    expect(sayCount(5)).toBe("5 letters");
  });
});

describe("sorting the letters", () => {
  it("leaves both public holes empty with no letters", () => {
    const sorted = sortLetters([], 0);
    expect(sorted).toEqual({ awaiting: [], answered: [], total: 0, shown: 0 });
    expect(sayMore(0, 0, sorted)).toBeNull();
  });

  it("files a letter as answered only when the owner replied under it", () => {
    expect(isAnswered(letter("a", []))).toBe(false);
    expect(isAnswered(letter("a", [reply("visitor", "1")]))).toBe(false);
    expect(isAnswered(letter("a", [reply("owner", "1")]))).toBe(true);
  });

  it("numbers letters as the mailbag does, newest first, counting down", () => {
    const sorted = sortLetters(
      [
        letter("c", [reply("owner", "1")]),
        letter("b", [reply("visitor", "2")]),
        letter("a", []),
      ],
      3
    );
    expect(sorted.answered.map((l) => [l.slug, l.number])).toEqual([["c", 3]]);
    expect(sorted.awaiting.map((l) => [l.slug, l.number])).toEqual([
      ["b", 2],
      ["a", 1],
    ]);
  });

  it("keeps a letter's opening to one short line", () => {
    const long = "word ".repeat(40);
    const [first] = sortLetters([letter("a", [], long)], 1).awaiting;
    expect(first?.opening.length).toBeLessThanOrEqual(57);
    expect(first?.opening.endsWith("…")).toBe(true);
  });

  it("points to the mailbag for what the list leaves out", () => {
    const items = Array.from({ length: 6 }, (_, i) => letter(`l${i}`, []));
    const sorted = sortLetters(items, 6);
    expect(sayMore(4, sorted.awaiting.length, sorted)).toBe(
      "And 2 letters more in the mailbag below."
    );
    expect(sayMore(6, 6, sorted)).toBeNull();
  });

  it("says when it sorted only the latest page of a longer mailbag", () => {
    const sorted = sortLetters([letter("a", [])], 30);
    expect(sorted.awaiting[0]?.number).toBe(30);
    expect(sayMore(1, 1, sorted)).toBe("Sorted from the latest 1 of 30.");
  });
});
