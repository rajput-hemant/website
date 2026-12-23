import { pathOf, thrown } from "@/flavors/ebru/lib/marbling/dish";
import type { Pigment } from "@/flavors/ebru/lib/marbling/pigments";
import { cn } from "@/flavors/ebru/lib/utils";

import { LazyDishHand } from "./lazy-dish-hand";

export type DishDrop = { x: number; y: number; r: number; hex: string };

/**
 * A test dish of size: inks floated as outlines (`lib/marbling/dish.ts`),
 * drawn as SVG on the server from the dish's opening drops, so the first
 * paint, print and a page with no script show the pattern. Once the page
 * is idle a hand arrives: the pots to choose from, a drop where the reader
 * clicks or taps, a comb where they draw, and buttons for each from the
 * keyboard. The SVG is decoration (aria-hidden); the buttons are the way in.
 */
export function TestDish({
  w,
  h,
  drops,
  pots,
  label,
  shape = "dish",
  className,
}: {
  /** The dish's own units; the SVG is scaled to its box. */
  w: number;
  h: number;
  /** The opening drops, in throwing order. */
  drops: readonly DishDrop[];
  /** The pots the reader may drop from. */
  pots: readonly Pigment[];
  /** What the dish is, for the hand's buttons and its status line. */
  label: string;
  /** "dish": a tray with a rim; "board": a strip of size the width of its box. */
  shape?: "dish" | "board";
  className?: string;
}) {
  const dish = thrown(w, h, drops);
  return (
    <div className={cn("eb-dish", `eb-dish-${shape}`, className)}>
      <div className="eb-dish-tray">
        <svg
          aria-hidden
          data-dish
          viewBox={`0 0 ${w} ${h}`}
          preserveAspectRatio="xMidYMid slice"
          className="eb-dish-svg"
        >
          <rect width={w} height={h} className="eb-dish-size" />
          <g data-dish-inks>
            {dish.inks.map((ink, i) => (
              <path key={i} d={pathOf(ink.points)} fill={ink.hex} />
            ))}
          </g>
        </svg>
        <span aria-hidden className="eb-dish-rim" />
      </div>
      <LazyDishHand w={w} h={h} drops={drops} pots={pots} label={label} />
    </div>
  );
}
