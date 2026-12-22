"use client";

import * as React from "react";
import { pad2, Seg } from "@/flavors/surface/components/ui/seg";
import { shownIndex, useKnob } from "@/flavors/surface/lib/knob/store";
import { cn } from "@/flavors/surface/lib/utils";

import type { KnobItem } from "./knob";

/**
 * The LCD beside a page's knob: which detent it points at, of how many, and
 * the name of what's there in dot matrix. Server-renders the first item.
 */
export function KnobReadout({
  items,
  unit,
  initial = 0,
  empty = false,
  compact = false,
  className,
}: {
  items: readonly KnobItem[];
  /** What a detent is called here: "Preset", "Track", "Section". */
  unit: string;
  initial?: number | undefined;
  /** The one detent is a placeholder: count zero of zero, not one of one. */
  empty?: boolean | undefined;
  /** A narrow module: smaller digits, and the name wraps onto two lines. */
  compact?: boolean | undefined;
  className?: string;
}) {
  const live = useKnob((s) => s.count === items.length);
  const shown = useKnob(shownIndex);
  const i = live ? Math.min(shown, items.length - 1) : initial;

  // LCD latency: a new value blanks for a beat, then fades in. Only on a change.
  const lcdRef = React.useRef<HTMLDivElement>(null);
  const lastRef = React.useRef(i);
  React.useEffect(() => {
    if (lastRef.current === i) return;
    lastRef.current = i;
    for (const el of lcdRef.current?.querySelectorAll("[data-lcd]") ?? []) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 50,
        delay: 30,
        easing: "linear",
        fill: "backwards",
      });
    }
  }, [i]);

  return (
    <div
      ref={lcdRef}
      className={cn("glass pt-2.5 pb-3", compact ? "px-3" : "px-4", className)}
    >
      <div
        data-lcd
        className={cn("flex items-end", compact ? "gap-3" : "gap-5")}
      >
        <div>
          <p className="legend mb-1.5 text-[0.6875rem]">{unit}</p>
          <Seg
            value={empty ? "00" : pad2(i + 1)}
            className={compact ? "h-7" : "h-9"}
          />
        </div>
        <div>
          <p className="legend mb-1.5 text-[0.6875rem]">Of</p>
          <Seg
            value={empty ? "00" : pad2(items.length)}
            className={compact ? "h-7" : "h-9"}
          />
        </div>
      </div>
      <p
        data-lcd
        className={cn(
          "matrix mt-2.5 border-t border-lcd-ink-2/35 pt-2 text-[0.875rem] leading-tight",
          compact ? "line-clamp-2 [overflow-wrap:anywhere]" : "truncate"
        )}
      >
        {items[i]?.label}
      </p>
    </div>
  );
}
