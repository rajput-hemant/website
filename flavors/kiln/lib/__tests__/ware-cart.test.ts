import { describe, expect, it } from "vitest";

import type { ChatReply, Question } from "@/lib/data/types";

import {
  draftRise,
  isAnswered,
  potByKey,
  potPath,
  potShape,
  sayCart,
  sayDraft,
  wareEntries,
} from "../ware-cart";

const question = (over: Partial<Question>): Question => ({
  id: "q",
  slug: "q",
  by: "visitor",
  body: "What got you into Rust?",
  status: "published",
  replies: [],
  submittedAt: "2026-03-01T10:00:00Z",
  publishedAt: "2026-03-01T12:00:00Z",
  lastActivityAt: "2026-03-01T12:00:00Z",
  ...over,
});

const reply = (by: "owner" | "visitor"): ChatReply => ({
  key: by,
  by,
  body: "Thanks",
  createdAt: "2026-03-02T10:00:00Z",
  status: "published",
});

const names = {
  owner: "The Maker",
  visitor: (name?: string) => name ?? "Anonymous",
};

describe("wareEntries", () => {
  it("numbers the leaf down from the total and fires each by the maker's answer", () => {
    const items = [
      question({ id: "1", slug: "one", replies: [reply("owner")] }),
      question({
        id: "2",
        slug: "two",
        authorName: "Asha",
        replies: [reply("visitor")],
      }),
      question({ id: "3", slug: "three", by: "owner" }),
    ];
    const entries = wareEntries(items, 12, names);
    expect(entries.map((e) => e.number)).toEqual([12, 11, 10]);
    expect(entries.map((e) => e.answered)).toEqual([true, false, false]);
    expect(entries.map((e) => e.author)).toEqual([
      "Anonymous",
      "Asha",
      "The Maker",
    ]);
    expect(entries[1]?.replies).toBe(1);
  });

  it("is empty for an empty leaf", () => {
    expect(wareEntries([], 0, names)).toEqual([]);
  });

  it("reads an answer only from the owner", () => {
    expect(isAnswered({ replies: [reply("visitor")] })).toBe(false);
    expect(isAnswered({ replies: [reply("visitor"), reply("owner")] })).toBe(
      true
    );
  });
});

describe("the pots", () => {
  it("throws the same pot for the same entry, taller for a longer one", () => {
    expect(potShape("abc", 40)).toEqual(potShape("abc", 40));
    expect(potShape("abc", 400).height).toBeGreaterThan(
      potShape("abc", 40).height
    );
    const { height } = potShape("abc", 1e9);
    expect(height).toBeLessThanOrEqual(1);
  });

  it("draws a closed silhouette on the foot, its mouth at the top", () => {
    for (const family of [0, 1, 2]) {
      const { body, lip } = potPath({ family, height: 0.5, width: 0.5 });
      expect(body.startsWith("M ")).toBe(true);
      expect(body.endsWith("Z")).toBe(true);
      expect(body).not.toMatch(/NaN/);
      expect(lip.y).toBeLessThan(82);
      expect(lip.rx).toBeGreaterThan(0);
    }
  });
});

describe("the visitor's pot", () => {
  it("stays a lump under the form's minimum and rises to full at its maximum", () => {
    expect(draftRise(0, 10, 1000)).toBe(0);
    expect(draftRise(5, 10, 1000)).toBeLessThanOrEqual(0.2);
    expect(draftRise(10, 10, 1000)).toBeCloseTo(0.32);
    expect(draftRise(1000, 10, 1000)).toBe(1);
    expect(draftRise(5000, 10, 1000)).toBe(1);
  });

  it("says the draft against the limits", () => {
    expect(sayDraft(0, 10, 1000)).toMatch(/Nothing written yet/);
    expect(sayDraft(4, 10, 1000)).toBe(
      "4 characters: 6 characters more and it stands."
    );
    expect(sayDraft(24, 10, 1000)).toBe(
      "24 characters: it stands, with room for 976 more."
    );
    expect(sayDraft(1003, 10, 1000)).toMatch(/3 characters too many/);
  });
});

describe("sayCart", () => {
  it("splits the cart by the maker's answer, and owns up to an empty one", () => {
    expect(sayCart([], 0)).toMatch(/first could be yours/);
    const entries = wareEntries(
      [
        question({ slug: "a", replies: [reply("owner")] }),
        question({ slug: "b" }),
      ],
      2,
      names
    );
    expect(sayCart(entries, 2)).toBe(
      "2 entries on the cart: 1 glazed, answered; 1 still bisque, waiting."
    );
    expect(sayCart(entries, 30)).toMatch(/^The latest 2 of 30 entries/);
  });

  it("sends Home and End to the ends", () => {
    expect(potByKey("Home", 3)).toBe(0);
    expect(potByKey("End", 3)).toBe(2);
    expect(potByKey("a", 3)).toBeNull();
  });
});
