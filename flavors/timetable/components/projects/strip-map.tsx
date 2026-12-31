"use client";

import * as React from "react";
import { flapTo } from "@/flavors/timetable/components/motion/riffle";
import { FlapText } from "@/flavors/timetable/components/ui/flap-text";
import { toDrum } from "@/flavors/timetable/lib/board";
import { cn, cssVars } from "@/flavors/timetable/lib/utils";

import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

export type StripStop = { id: string; name: string };

/** Modules on the next-stop indicator. */
const CELLS = 18;

/** A stop's name cut to whole words to fit the indicator. */
export function indicatorText(name: string, cells = CELLS) {
  const drum = toDrum(name);
  if (drum.length <= cells) return drum;
  const cut = drum.slice(0, cells + 1);
  const space = cut.lastIndexOf(" ");
  return (space > cells / 2 ? cut.slice(0, space) : cut.slice(0, cells)).trim();
}

/**
 * The in-car strip map, stuck under the sign band while the case study
 * reads: one stop per section, the train marker riding along as the reader
 * scrolls, and the next-stop indicator that flips at each stop. Stops are
 * in-page links. Before JS it is a plain list of the stops.
 */
export function StripMap({
  stops,
  colour,
  terminus,
  className,
}: {
  stops: StripStop[];
  /** The line's colour slot. */
  colour: number;
  /** The last stop's name, the change at the end of the line. */
  terminus: string;
  className?: string;
}) {
  const ids = React.useMemo(() => stops.map((s) => s.id), [stops]);
  const { index, progress } = useSectionProgress(ids);
  const flap = React.useRef<HTMLSpanElement>(null);
  const span = Math.max(1, stops.length - 1);
  const at = index < 0 ? 0 : Math.min(span, index + progress);
  const next =
    index < 0
      ? stops[0]?.name
      : index + 1 < stops.length
        ? stops[index + 1]?.name
        : terminus;
  const label = index + 1 >= stops.length ? "Change" : "Next";
  const text = indicatorText(next ?? terminus);

  React.useEffect(() => {
    const board = flap.current?.querySelector<HTMLElement>("[data-flap]");
    if (board) flapTo(board, text.padEnd(CELLS));
  }, [text]);

  return (
    <nav
      aria-label="Stops on this page"
      data-strip-map
      style={cssVars({
        "--c": `var(--color-line-${colour})`,
        "--at": String(at / span),
      })}
      className={cn(
        "sticky top-(--header-height) z-20 border-b border-rule bg-ground/95 backdrop-blur-sm transition-[top] duration-(--duration-ui) print:hidden",
        className
      )}
    >
      <div className="mx-auto grid max-w-[100rem] items-center gap-x-6 gap-y-2 px-gutter py-2.5 md:grid-cols-[auto_minmax(0,1fr)]">
        <p className="flex items-center gap-3 rounded-md bg-board px-3 py-1.5 text-flap max-md:hidden">
          {/* Wide enough for either word, so the board never moves. */}
          <span className="min-w-[7ch] font-mono text-mono-xs font-semibold tracking-[0.1em] text-flap-soft uppercase">
            {label}
          </span>
          <span ref={flap} className="inline-flex">
            <FlapText text={text} cells={CELLS} size="sm" signal />
          </span>
        </p>
        <p
          aria-live="polite"
          data-strip-next
          className="flex min-w-0 items-baseline gap-2 font-mono text-mono-xs font-semibold md:sr-only"
        >
          <span className="shrink-0 rounded-sm bg-board px-1.5 py-0.5 tracking-[0.1em] text-flap uppercase">
            {label === "Next" ? "Next stop" : "Change for"}
          </span>
          <span className="min-w-0 truncate text-ink">{next}</span>
        </p>
        <div className="relative min-w-0">
          <span
            aria-hidden
            className="absolute top-[0.6875rem] right-3 left-3 h-1.5 rounded-full bg-rule"
          />
          <span
            aria-hidden
            className="absolute top-[0.6875rem] left-3 h-1.5 w-[calc((100%-1.5rem)*var(--at))] rounded-full bg-(--c) motion:transition-[width] motion:duration-300"
          />
          <ol className="relative flex justify-between">
            {stops.map((stop, i) => {
              const passed = index >= 0 && i <= index;
              return (
                <li
                  key={stop.id}
                  className="flex min-w-0 flex-1 justify-center first:justify-start last:justify-end"
                >
                  <a
                    href={`#${stop.id}`}
                    aria-current={i === index ? "location" : undefined}
                    className={cn(
                      "group grid min-h-11 min-w-11 justify-items-center gap-1 px-1 text-center",
                      i === 0 && "justify-items-start",
                      i === stops.length - 1 && "justify-items-end"
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "mt-1 block size-4 rounded-full border-[3px] transition-colors",
                        passed
                          ? "border-ink bg-surface"
                          : "border-ink-faint bg-ground",
                        "group-aria-[current=location]:bg-signal"
                      )}
                    />
                    <span
                      className={cn(
                        "line-clamp-2 max-w-[16ch] font-mono text-mono-xs leading-tight font-semibold text-balance text-ink-soft group-aria-[current=location]:text-ink max-sm:sr-only fine:group-hover:text-ink",
                        i === 0 && "text-left",
                        i === stops.length - 1 && "text-right"
                      )}
                    >
                      {stop.name}
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
          {/* The train rides a track-wide box moved by transform, not by
              its left edge, so its run is never a layout shift. The outer
              box clips it: at the end of the line it hangs a whole track
              past the edge and would otherwise widen the page. */}
          <span
            aria-hidden
            className="pointer-events-none absolute -inset-x-1 inset-y-0 overflow-x-clip"
          >
            <span className="absolute inset-x-4 top-[0.3125rem] h-[1.125rem] translate-x-[calc(var(--at)*100%)] motion:transition-transform motion:duration-300">
              <span
                data-train
                className="absolute top-0 left-0 h-full w-7 -translate-x-1/2 rounded-[4px] border-2 border-ink bg-(--c)"
              />
            </span>
          </span>
        </div>
      </div>
    </nav>
  );
}
