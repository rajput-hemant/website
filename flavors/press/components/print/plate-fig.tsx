import type * as React from "react";
import { cn } from "@/flavors/press/lib/utils";

/**
 * A figure printed on the sheet, not floating over it: the caption in a
 * fixed 10rem column (above it on a phone), the view seated on a bed with a
 * ground rule and a contact shadow, so a small prop reads as an object on
 * the stone and not a placeholder in a blank band.
 */
export function PlateFig({
  caption,
  children,
  className,
  stacked = false,
}: {
  /** Printed as the figure's slug: "Fig. 1  The signatures ...". */
  caption: React.ReactNode;
  /** The view (a `ViewSlot`). */
  children: React.ReactNode;
  className?: string;
  /** Caption under the bed at every width, for a narrow margin column. */
  stacked?: boolean;
}) {
  return (
    <figure
      data-print="hide"
      className={cn("plate-fig", stacked && "plate-fig-stacked", className)}
    >
      <figcaption className="plate-fig-caption slug">{caption}</figcaption>
      <div className="plate-fig-bed">{children}</div>
    </figure>
  );
}
