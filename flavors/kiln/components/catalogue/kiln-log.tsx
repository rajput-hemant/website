import { pad2, type Firing } from "@/flavors/kiln/lib/catalogue";
import { cn } from "@/flavors/kiln/lib/utils";

import { formatMonthYear } from "@/lib/format";

/**
 * The kiln log: every role as a firing, newest first, with a firing chart
 * above it. Each bar runs from the role's first month to its last (or this
 * month), on one shared axis of years; the firing still in the kiln is
 * celadon. The chart is a picture of the table below it, so it is hidden
 * from assistive tech.
 */
export function KilnLog({
  firings,
  hrefFor,
  headingLevel = "h3",
  className,
}: {
  firings: readonly Firing[];
  /** Where each company's name links, if anywhere (an anchor on Experience). */
  hrefFor?: (id: string) => string;
  headingLevel?: "h2" | "h3" | "p";
  className?: string;
}) {
  if (firings.length === 0) return null;
  const from = Math.min(...firings.map((f) => f.start));
  const to = Math.max(...firings.map((f) => f.end)) + 1;
  const span = Math.max(1, to - from);
  const firstYear = Math.floor(from / 12);
  const lastYear = Math.floor((to - 1) / 12);
  const years: number[] = [];
  for (let y = firstYear + 1; y <= lastYear; y++) years.push(y);
  const at = (month: number) => `${((month - from) / span) * 100}%`;
  const Heading = headingLevel;

  return (
    <div className={cn("grid gap-6", className)}>
      <div aria-hidden className="relative pt-6">
        <div className="relative grid gap-1.5">
          {[...firings].reverse().map((f) => (
            <div key={f.role.id} className="relative h-2.5">
              <span
                className={cn(
                  "absolute inset-y-0 rounded-full",
                  f.current ? "bg-accent" : "bg-faint/55"
                )}
                style={{
                  left: at(f.start),
                  width: `max(0.5rem, ${((f.end + 1 - f.start) / span) * 100}%)`,
                }}
              />
            </div>
          ))}
        </div>
        {years.map((year) => (
          <span
            key={year}
            className="absolute top-0 bottom-0 border-l border-line"
            style={{ left: at(year * 12) }}
          >
            <span className="absolute -top-0.5 left-1.5 label figures">
              {year}
            </span>
          </span>
        ))}
      </div>
      <ol className="border-t border-line-strong">
        {firings.map((f) => (
          <li
            key={f.role.id}
            className="log-row grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 gap-y-1 border-b border-line py-4 sm:grid-cols-[5.5rem_minmax(0,1.3fr)_minmax(0,1fr)_auto] sm:items-baseline"
          >
            <span className="label figures">Firing {pad2(f.n)}</span>
            <Heading className="font-display text-[1.5rem] leading-tight font-semibold">
              {hrefFor ? (
                <a
                  href={hrefFor(f.role.id)}
                  className="underline decoration-transparent underline-offset-[0.2em] transition-[text-decoration-color] duration-(--duration-ui) fine:hover:decoration-accent"
                >
                  {f.role.company}
                </a>
              ) : (
                f.role.company
              )}
            </Heading>
            <span className="text-soft max-sm:col-start-2">{f.role.title}</span>
            <span className="text-sm text-soft figures max-sm:col-start-2 sm:text-right">
              {formatMonthYear(f.role.startDate)} to{" "}
              {f.role.endDate ? formatMonthYear(f.role.endDate) : "now"}
              <span aria-hidden> · </span>
              <span className="sr-only">, </span>
              {f.current ? (
                <span className="text-accent">in the kiln</span>
              ) : (
                f.tenure
              )}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
