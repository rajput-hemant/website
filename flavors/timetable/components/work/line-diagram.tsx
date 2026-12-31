"use client";

import * as React from "react";
import { cn, cssVars } from "@/flavors/timetable/lib/utils";

import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

export type DiagramStop = {
  id: string;
  name: string;
  /** A short second line: the dates. */
  note: string;
  /** Line colour slot. */
  colour: number;
};

/**
 * /work's sticky vertical line diagram: every role as a station down one
 * line, each in its own colour, with the train riding down it as the line
 * guides read. Stations are in-page links; the one being read is lit.
 */
export function LineDiagram({
  stops,
  className,
}: {
  stops: DiagramStop[];
  className?: string;
}) {
  const ids = React.useMemo(() => stops.map((s) => s.id), [stops]);
  const { index, progress } = useSectionProgress(ids);
  const span = Math.max(1, stops.length - 1);
  const at = index < 0 ? 0 : Math.min(span, index + progress) / span;
  const here = stops[Math.max(0, index)];

  return (
    <nav
      aria-label="Lines on this page"
      style={cssVars({
        "--at": String(at),
        "--c": `var(--color-line-${here?.colour ?? 1})`,
      })}
      className={cn("relative", className)}
    >
      <span
        aria-hidden
        className="absolute top-3 bottom-3 left-[0.6875rem] w-1.5 rounded-full bg-rule"
      />
      <span
        aria-hidden
        className="absolute top-3 left-[0.6875rem] h-[calc((100%-1.5rem)*var(--at))] w-1.5 rounded-full bg-(--c) motion:transition-[height,background-color] motion:duration-300"
      />
      {/* The train rides a track-tall box moved by transform, not by its
          top edge, so its run is never a layout shift. The outer box clips
          what the box hangs below the list. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -inset-y-1 z-10 overflow-y-clip"
      >
        <span className="absolute inset-y-4 left-[0.875rem] w-0 translate-y-[calc(var(--at)*100%)] motion:transition-transform motion:duration-300">
          <span
            data-train
            className="absolute top-0 left-0 h-7 w-[1.125rem] -translate-x-1/2 -translate-y-1/2 rounded-[4px] border-2 border-ink bg-(--c) motion:transition-colors motion:duration-300"
          />
        </span>
      </span>
      <ol className="relative grid gap-1">
        {stops.map((stop, i) => (
          <li key={stop.id}>
            <a
              href={`#${stop.id}`}
              aria-current={i === index ? "location" : undefined}
              style={cssVars({ "--s": `var(--color-line-${stop.colour})` })}
              className="group grid min-h-14 grid-cols-[1.75rem_minmax(0,1fr)] items-center gap-3 rounded-md pr-2"
            >
              <span
                aria-hidden
                className="block size-5 justify-self-center rounded-full border-[4px] border-(--s) bg-surface transition-colors group-aria-[current=location]:bg-signal"
              />
              <span className="min-w-0">
                <span className="block truncate font-bold group-aria-[current=location]:text-ink fine:group-hover:underline">
                  {stop.name}
                </span>
                <span className="block font-mono text-mono-xs text-ink-soft">
                  {stop.note}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
