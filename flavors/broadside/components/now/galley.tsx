import { Pull } from "@/flavors/broadside/components/interaction/pull";
import { linkClass } from "@/flavors/broadside/components/ui/link-class";
import { firstLine, tallyYears } from "@/flavors/broadside/lib/galley";

import { updateCategoryLabels } from "@/lib/data/labels";
import type { Update } from "@/lib/data/types";
import { formatDate } from "@/lib/format";
import { hrefProps } from "@/lib/safe-href";

/** The most lines the galley carries: the latest years, then the first line ever set. */
export const GALLEY_LINES = 6;
/** How far the galley hangs out of the press before anyone pulls it. */
const HANGS = 0.36;

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/**
 * The galley proof: the log as a compositor tallies it before it is made
 * up, not the log's lines again (they stand in full below). One slug per
 * year, newest first: the lines set that year, what kinds of line, and the
 * day its first was set; the strip ends on the first line the log ever
 * set, word for word. It hangs on a strip of proof paper from under the
 * press's roller. Pull its lip down (drag, or the slider's keys) to draw
 * the rest of the strip out; it stays where it is left. Every slug is in
 * the page whatever the pull (the strip is only clipped), and focus on a
 * link still in the press pulls it out. Motion off is handled in CSS. On
 * paper it goes: the log below prints every line.
 */
export function Galley({ entries }: { entries: readonly Update[] }) {
  const first = firstLine(entries);
  if (!first) return null;
  const years = tallyYears(entries).slice(0, GALLEY_LINES - 1);
  const count = years.length + 1;
  return (
    <figure
      aria-labelledby="galley-caption"
      data-print="hide"
      className="galley"
    >
      <figcaption id="galley-caption" className="meta text-ink">
        Galley proof · the log tallied, {plural(count, "slug")}
      </figcaption>
      <Pull axis="y" initial={HANGS} say="lines" className="galley-press">
        <div aria-hidden className="galley-roller" />
        <div data-pull-run className="galley-run">
          <div className="galley-strip">
            <ol data-pull-grab className="galley-paper">
              {years.map((year) => (
                <li key={year.year} data-pull-line className="galley-line">
                  <p className="flex items-baseline justify-between gap-3">
                    <a
                      href={`#log-${year.year}`}
                      className={`galley-year ${linkClass}`}
                    >
                      {year.year}
                    </a>
                    <span className="meta text-ink">
                      {plural(year.count, "line")}
                    </span>
                  </p>
                  <p className="mt-1 text-[0.9375rem] leading-snug">
                    {year.kinds
                      .map((k) => `${updateCategoryLabels[k.category]} ${k.n}`)
                      .join(" · ")}
                  </p>
                  <p className="meta">
                    First set{" "}
                    <time dateTime={year.first.date}>
                      {formatDate(year.first.date)}
                    </time>
                  </p>
                </li>
              ))}
              <li data-pull-line className="galley-line galley-first">
                <p className="flex items-baseline justify-between gap-3 meta">
                  <span className="text-ink">The first line set</span>
                  <time dateTime={first.date}>{formatDate(first.date)}</time>
                </p>
                <p className="mt-1 serif text-[1.125rem] leading-snug">
                  {first.link ? (
                    <a {...hrefProps(first.link)} className={linkClass}>
                      {first.text}
                    </a>
                  ) : (
                    first.text
                  )}
                </p>
              </li>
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
