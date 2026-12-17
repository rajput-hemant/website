import {
  bridgeOpen,
  encodeBoard,
  jewelItem,
  litJewel,
  parseBoard,
  withBridge,
} from "@/flavors/calibre/lib/scene/poses";
import { describe, expect, it } from "vitest";

describe("litJewel", () => {
  const board = parseBoard(encodeBoard({ jewels: 9, lit: 3 }));

  it("lights the page's own jewel when no card is pointed at", () => {
    expect(litJewel(board, null)).toBe(3);
    expect(litJewel(board, "piece:other")).toBe(3);
  });

  it("lights a hovered card's jewel instead", () => {
    expect(litJewel(board, jewelItem(7))).toBe(7);
  });

  it("ignores a card outside this movement", () => {
    expect(litJewel(board, jewelItem(12))).toBe(3);
    expect(litJewel(board, jewelItem(0))).toBe(3);
  });
});

describe("board", () => {
  it("reads the plain form with a resting dial, every bridge on and no focus", () => {
    expect(parseBoard("9:3")).toEqual({
      jewels: 9,
      lit: 3,
      dial: 0,
      open: 0,
      focus: false,
    });
  });

  it("round-trips the dial, the lifted bridges and the focus", () => {
    const board = { jewels: 9, lit: 4, dial: 3, open: 5, focus: true };
    expect(encodeBoard(board)).toBe("9:4:d3:o5:f");
    expect(parseBoard(encodeBoard(board))).toEqual(board);
  });

  it("drops a dial past the last jewel and bridges the movement lacks", () => {
    expect(parseBoard("9:1:d9:o15")).toMatchObject({ dial: 0, open: 7 });
  });

  it("shows a plain movement for anything malformed", () => {
    expect(parseBoard("nine:3")).toMatchObject({ lit: 0, dial: 0, open: 0 });
  });

  it("lifts and seats bridges one bit at a time", () => {
    const open = withBridge(withBridge(0, 0, true), 2, true);
    expect(open).toBe(5);
    expect(bridgeOpen(open, 1)).toBe(false);
    expect(bridgeOpen(withBridge(open, 0, false), 0)).toBe(false);
  });
});
