import { linkClass } from "@/flavors/darkroom/components/ui/link-class";
import { printWords } from "@/flavors/darkroom/lib/drying";
import { STOCK } from "@/flavors/darkroom/lib/roll";
import { cn, cssVars } from "@/flavors/darkroom/lib/utils";

import type { Now } from "@/lib/data/types";
import { hrefProps } from "@/lib/safe-href";

import { LazySwingLayer } from "./lazy-swing-layer";

const TILTS = ["-1.4deg", "0.9deg", "-0.5deg", "1.3deg", "-0.9deg"];

/**
 * The drying line: what I'm on now, one print per item, clipped to a wire
 * and still wet. Each print is set in type from the item's own words. The prints hang at the small angles they were clipped at
 * and swing when brushed or flicked; the caption is pinned under each print
 * and never turns, so it stays crisp to read.
 */
export function DryingLine({
  items,
  className,
}: {
  items: Now["items"];
  className?: string;
}) {
  return (
    <div className={cn("relative pt-3", className)}>
      <span
        aria-hidden
        className="absolute inset-x-[-2vw] top-3 h-px bg-line-strong"
      />
      <ol className="grid gap-x-6 gap-y-12 pt-0 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, i) => (
          <li key={item.text} data-scene-item={`now:${i}`} className="relative">
            <div
              aria-hidden
              data-swing
              style={cssVars({ "--tilt": TILTS[i % TILTS.length] ?? "0deg" })}
              className="swing relative origin-top pt-5"
            >
              <span className="absolute top-[-0.4rem] left-1/2 z-[1] h-6 w-3 -translate-x-1/2 rounded-[2px] bg-soft shadow-[inset_0_-6px_0_var(--color-faint)]" />
              <div className="rounded-[2px] bg-paper p-3 shadow-sheet">
                {/* A type print: the item's own words, reversed out of
                    the paper like a title card printed from a negative. */}
                <div className="now-print grid aspect-[3/2] content-between p-[8%]">
                  <span className="edge text-[0.75rem] text-inherit">
                    ▸{String(i + 1).padStart(2, "0")} / {STOCK}
                  </span>
                  <span className="text-[clamp(1.5rem,1rem+1.6vw,2.25rem)] leading-[0.95] font-bold tracking-[-0.035em] text-balance">
                    {printWords(item.text)}
                  </span>
                </div>
              </div>
            </div>
            <p className="px-1 pt-4 text-[1.0625rem] leading-snug font-medium">
              <span className="mr-2 edge">▸{i + 1}</span>
              {item.link ? (
                <a {...hrefProps(item.link)} className={linkClass}>
                  {item.text}
                </a>
              ) : (
                item.text
              )}
            </p>
          </li>
        ))}
      </ol>
      <LazySwingLayer />
    </div>
  );
}
