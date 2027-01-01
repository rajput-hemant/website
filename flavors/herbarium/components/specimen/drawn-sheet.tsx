import * as React from "react";
import {
  plateOfBoard,
  type PlateDrawing,
} from "@/flavors/herbarium/lib/specimen/plate";

import { Plate } from "./plate";

export { BedPoster } from "../key/bed-poster";

/**
 * A sheet's plate, drawn, and its scale bar's width: what a sheet shows of
 * its plant. This module (the grower with it) loads apart from the page's
 * own script, through `lazy-drawn.tsx`.
 */
export type DrawnSheet = {
  /** The board the plate was grown from, so a sheet knows it is its own. */
  board: string;
  plate: React.ReactNode;
  /** The scale bar's width: one season at the plant's own scale. */
  scale: string | null;
};

/** The slot a full sheet's plate meets: its width, `ratio` times as tall. */
export const sheetRatio = (compact: boolean) => (compact ? 6 / 5 : 5 / 4);

/**
 * One season at the plant's own scale, as a CSS width. The slot is the
 * sheet's full content width (100cqw) and `ratio` times as tall, and the
 * plate meets it like SVG's `xMidYMid meet`, so its scale is the smaller of
 * the two fits.
 */
export function scaleWidth(drawing: PlateDrawing, ratio: number): string {
  const [, , w = 1, h = 1] = drawing.viewBox.split(" ").map(Number);
  const share = Math.min(drawing.season / w, (ratio * drawing.season) / h);
  return `${(share * 100).toFixed(2)}cqw`;
}

/** Grows and draws the plate for `board`, on a sheet `compact` or not. */
export function drawSheet(board: string, compact = false): DrawnSheet {
  const drawing = plateOfBoard(board);
  return {
    board,
    plate: drawing ? <Plate drawing={drawing} /> : null,
    scale: drawing ? scaleWidth(drawing, sheetRatio(compact)) : null,
  };
}

/**
 * The plate for `board` (nothing for a board it cannot read); `onReady`
 * runs once it is in the page.
 */
export function SheetPlate({
  board,
  onReady,
}: {
  board: string;
  onReady?: (() => void) | undefined;
}) {
  React.useLayoutEffect(() => onReady?.(), [onReady]);
  return drawSheet(board).plate;
}

/** The scale bar: one season at the plant's own scale. */
export function SheetScale({
  board,
  compact,
}: {
  board: string;
  compact: boolean;
}) {
  const scale = drawSheet(board, compact).scale;
  return scale ? (
    <span
      className="relative h-1.5 shrink-0 border-x border-b border-ink"
      style={{ width: scale }}
    >
      <span className="absolute bottom-0 left-1/2 h-1 w-px bg-ink" />
    </span>
  ) : null;
}
