import { CasebackFit } from "@/flavors/calibre/components/ask/caseback-fit";
import { cn } from "@/flavors/calibre/lib/utils";

import { askEntryHref, excerpt } from "@/lib/ask/format";
import type { Question } from "@/lib/data/types";

/** Rings engraved round the caseback, newest outermost. */
const RINGS = 6;
const OUTER = 45;
const STEP = 4.6;
const FONT = 3;

/** A whole circle from nine o'clock, clockwise over the top: the line's path. */
const ringPath = (r: number) =>
  `M ${50 - r} 50 a ${r} ${r} 0 1 1 ${2 * r} 0 a ${r} ${r} 0 1 1 ${-2 * r} 0`;

/**
 * The caseback: the newest approved questions engraved round a steel disc,
 * one line per question on its own ring, newest outermost. Each line is a
 * link to its thread (SVG `textPath`, real text, no canvas). The centre
 * reads how many requests the book holds.
 */
export function Caseback({
  threads,
  total,
  centre,
  className,
}: {
  threads: readonly Question[];
  total: number;
  /** What the centre reads instead of the book's count, e.g. on a thread. */
  centre?: { figure: string; caption: string } | undefined;
  className?: string;
}) {
  const lines = threads.slice(0, RINGS);
  // An empty book engraves one sample line, which takes the reader to the
  // order form: the caseback is the empty state, and the only one.
  const sample = lines.length === 0 && !centre;
  return (
    <figure className={cn("mx-auto w-full max-w-[34rem]", className)}>
      <svg
        viewBox="0 0 100 100"
        role="group"
        aria-label={
          centre
            ? "This question, engraved on the caseback"
            : "Questions engraved on the caseback, newest outermost"
        }
        className="caseback block w-full"
      >
        <defs>
          {lines.map((thread, i) => (
            <path
              key={thread.slug}
              id={`ring-${thread.slug}`}
              d={ringPath(OUTER - i * STEP - FONT * 0.35)}
            />
          ))}
          {sample ? (
            <path id="ring-sample" d={ringPath(OUTER - FONT * 0.35)} />
          ) : null}
        </defs>
        <circle cx="50" cy="50" r="49.4" className="caseback-rim" />
        <circle cx="50" cy="50" r="47.6" className="caseback-plate" />
        {/* Empty rings wait for the lines still to come. */}
        {sample ? (
          <a
            href="#start"
            data-focus-composer
            className="caseback-line caseback-sample"
          >
            <text fontSize={FONT} className="font-spec" letterSpacing="0.5">
              <textPath href="#ring-sample">
                YOUR QUESTION HERE · WRITE IT IN THE BOOK ABOVE AND IT IS CUT ON
                THIS RING ·
              </textPath>
            </text>
          </a>
        ) : null}
        {Array.from(
          { length: RINGS - lines.length - (sample ? 1 : 0) },
          (_, k) => (
            <circle
              key={k}
              cx="50"
              cy="50"
              r={OUTER - (lines.length + (sample ? 1 : 0) + k) * STEP + 1.6}
              fill="none"
              className="stroke-line"
              strokeWidth="0.2"
            />
          )
        )}
        {lines.map((thread, i) => {
          const r = OUTER - i * STEP;
          const room = Math.floor((2 * Math.PI * r * 0.92) / (FONT * 0.56));
          return (
            <g key={thread.slug}>
              <circle
                cx="50"
                cy="50"
                r={r + 1.6}
                fill="none"
                className="stroke-line"
                strokeWidth="0.2"
              />
              <a href={askEntryHref(thread.slug)} className="caseback-line">
                <text
                  fontSize={FONT}
                  className="font-spec"
                  data-fit={excerpt(thread.body, 400)}
                >
                  <textPath href={`#ring-${thread.slug}`}>
                    {excerpt(thread.body, room)}
                  </textPath>
                </text>
              </a>
            </g>
          );
        })}
        <text
          x="50"
          y="49"
          textAnchor="middle"
          fontSize="9"
          className="fill-ink font-display-italic"
        >
          {centre ? centre.figure : total > 0 ? total : "Open"}
        </text>
        <text
          x="50"
          y="56"
          textAnchor="middle"
          fontSize="2.6"
          letterSpacing="0.6"
          className="fill-soft font-spec"
        >
          {centre
            ? centre.caption.toUpperCase()
            : total === 0
              ? "NOTHING ENGRAVED YET"
              : `${total === 1 ? "REQUEST" : "REQUESTS"} ENGRAVED`}
        </text>
      </svg>
      <CasebackFit />
    </figure>
  );
}
