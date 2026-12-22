import { cards } from "@/flavors/jacquard/content";
import { cardIndexFor, holes } from "@/flavors/jacquard/lib/cards";
import { describe, expect, it } from "vitest";

describe("holes", () => {
  it("punches a card's number in binary, high bit first", () => {
    expect(holes(1)).toEqual([false, false, false, true]);
    expect(holes(6)).toEqual([false, true, true, false]);
    expect(holes(8)).toEqual([true, false, false, false]);
  });

  it("gives every card a different pattern", () => {
    const patterns = cards.map((card) => holes(card.n).join());
    expect(new Set(patterns).size).toBe(cards.length);
  });
});

describe("cardIndexFor", () => {
  it("finds the card for a page and the pages under it", () => {
    expect(cards[cardIndexFor("/")]?.href).toBe("/");
    expect(cards[cardIndexFor("/projects")]?.href).toBe("/projects");
    expect(cards[cardIndexFor("/projects/shellai")]?.href).toBe("/projects");
    expect(cards[cardIndexFor("/ask/page/2")]?.href).toBe("/ask");
  });

  it("finds no card for a page outside the chain", () => {
    expect(cardIndexFor("/owner")).toBe(-1);
    expect(cardIndexFor("/nope")).toBe(-1);
  });
});
