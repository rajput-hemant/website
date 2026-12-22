import { cssVars } from "@/flavors/calibre/lib/css-vars";
import { trace, type TraceEntry } from "@/flavors/calibre/lib/trace";
import { cn } from "@/flavors/calibre/lib/utils";

/**
 * The timegrapher: a rate chart across the years, a line per category and a
 * beat mark per log entry, as a watchmaker reads a movement's regularity.
 * A click on a mark scrolls to its entry. The trace is a picture of the log
 * below; keyboard and screen readers use the log and its year links, so the
 * marks are taken out of the tab order.
 */
export function Timegrapher({
  entries,
  order,
  labels,
  className,
}: {
  entries: readonly (TraceEntry & { text: string })[];
  order: readonly string[];
  labels: Readonly<Record<string, string>>;
  className?: string;
}) {
  const { lines, marks, years } = trace(entries, order);
  const text = new Map(
    entries.map((e) => [e.id, `${e.date.slice(0, 10)} · ${e.text}`])
  );
  const rows = Math.max(1, lines.length);
  return (
    <figure className={cn("timegrapher", className)}>
      <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3">
        <ul
          aria-hidden
          className="grid"
          style={{ gridTemplateRows: `repeat(${rows}, 2.25rem)` }}
        >
          {lines.map((line) => (
            <li key={line} className="flex items-center spec">
              {labels[line] ?? line}
            </li>
          ))}
        </ul>
        <div
          aria-hidden
          className="[container-type:inline-size] relative"
          style={{ height: `${rows * 2.25}rem` }}
        >
          {lines.map((line, i) => (
            <span
              key={line}
              className="absolute inset-x-0 border-t border-dashed border-line"
              style={{ top: `${(i + 0.5) * 2.25}rem` }}
            />
          ))}
          {years.map((year) => (
            <span
              key={year.year}
              className="absolute inset-y-0 border-l border-line-strong"
              style={{ left: `${year.x * 100}%` }}
            />
          ))}
          {marks.map((mark) => (
            <a
              key={mark.id}
              href={`#entry-${mark.id}`}
              tabIndex={-1}
              data-tip={text.get(mark.id)}
              data-side={mark.x > 0.5 ? "end" : "start"}
              className="trace-mark absolute -translate-x-1/2 -translate-y-1/2"
              style={{
                left: `${mark.x * 100}%`,
                top: `${(mark.line + 0.5) * 2.25}rem`,
                ...cssVars({
                  "--room": Math.round(Math.max(mark.x, 1 - mark.x) * 100),
                }),
              }}
            />
          ))}
        </div>
      </div>
      <div aria-hidden className="relative mt-2 ml-[calc(5.5rem+0.75rem)] h-5">
        {years.map((year) => (
          <span
            key={year.year}
            className="absolute -translate-x-1/2 numeral-italic text-soft"
            style={{ left: `${year.x * 100}%` }}
          >
            {year.year}
          </span>
        ))}
      </div>
      <figcaption className="mt-4 spec">
        Rate trace · one beat mark per log entry, {entries.length} in all
      </figcaption>
    </figure>
  );
}
