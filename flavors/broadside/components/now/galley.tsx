import { Pull } from "@/flavors/broadside/components/interaction/pull";
import { linkClass } from "@/flavors/broadside/components/ui/link-class";

import { updateCategoryLabels } from "@/lib/data/labels";
import type { Update } from "@/lib/data/types";
import { formatShortDate } from "@/lib/format";
import { hrefProps } from "@/lib/safe-href";

/** The most lines the galley carries: the log's latest. */
export const GALLEY_LINES = 6;
/** How far the galley hangs out of the press before anyone pulls it. */
const HANGS = 0.36;

/**
 * The galley proof: the log's latest lines, set and hanging on a strip of
 * proof paper from under the press's roller. Pull its lip down (drag, or
 * the slider's keys) to draw the rest of the strip out; it stays where it
 * is left. Every line is in the page whatever the pull (the strip is only
 * clipped), and focus on a line still in the press pulls it out. Motion off
 * is handled in CSS. On paper it goes: the log below prints the same lines.
 */
export function Galley({ entries }: { entries: readonly Update[] }) {
  const lines = entries.slice(0, GALLEY_LINES);
  if (lines.length === 0) return null;
  return (
    <figure
      aria-labelledby="galley-caption"
      data-print="hide"
      className="galley"
    >
      <figcaption id="galley-caption" className="meta text-ink">
        Galley proof · the log&rsquo;s last {lines.length} lines
      </figcaption>
      <Pull axis="y" initial={HANGS} say="lines" className="galley-press">
        <div aria-hidden className="galley-roller" />
        <div data-pull-run className="galley-run">
          <div className="galley-strip">
            <ol data-pull-grab className="galley-paper">
              {lines.map((entry) => (
                <li key={entry.id} data-pull-line className="galley-line">
                  <p className="flex items-baseline justify-between gap-3 meta">
                    <time dateTime={entry.date} className="text-ink">
                      {formatShortDate(entry.date)}
                    </time>
                    <span>{updateCategoryLabels[entry.category]}</span>
                  </p>
                  <p className="mt-1 text-[0.9375rem] leading-snug">
                    {entry.link ? (
                      <a {...hrefProps(entry.link)} className={linkClass}>
                        {entry.text}
                      </a>
                    ) : (
                      entry.text
                    )}
                  </p>
                </li>
              ))}
            </ol>
          </div>
          <div
            role="slider"
            tabIndex={0}
            data-pull-handle
            data-pull-grab
            aria-label="Pull the galley proof"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(HANGS * 100)}
            aria-valuetext={`${Math.round(HANGS * 100)}% out`}
            aria-orientation="vertical"
            className="galley-lip"
          >
            <span aria-hidden>Pull</span>
          </div>
        </div>
      </Pull>
    </figure>
  );
}
