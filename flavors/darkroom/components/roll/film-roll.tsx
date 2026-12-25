import Link from "next/link";
import {
  rollColumns,
  STOCK,
  type RollFrame,
} from "@/flavors/darkroom/lib/roll";
import { cn, cssVars } from "@/flavors/darkroom/lib/utils";

import { formatMonthYear } from "@/lib/format";
import { pad2 } from "@/lib/pad2";

/**
 * The experience roll: one strip of film, one frame per role, oldest first
 * as a roll is shot. On a wide screen the whole roll fits the page and each
 * frame is as wide as the role lasted; narrower, it scrolls sideways and
 * opens on the role running now. The start date is printed on the rebate
 * like a dated edge code; the role running now carries a grease tag.
 */
export function FilmRoll({
  frames,
  hrefFor,
  compact = false,
  className,
}: {
  frames: readonly RollFrame[];
  hrefFor: (id: string) => string;
  /** Shorter frames on a wide screen, for the roll held in the gate on /work. */
  compact?: boolean;
  className?: string;
}) {
  const ordered = [...frames].sort((a, b) => a.n - b.n);
  return (
    <div
      data-scroll-end
      className={cn(
        "roll-scroller -mx-gutter overflow-x-auto overscroll-x-contain px-gutter pt-5 pb-2 lg:mx-0 lg:overflow-visible lg:px-0",
        className
      )}
    >
      <ol
        aria-label="Roles, oldest first"
        style={cssVars({ "--roll-cols": rollColumns(frames) })}
        className="perfs grid w-max min-w-full auto-cols-[minmax(15rem,1fr)] grid-flow-col gap-x-1.5 px-2 py-6.5 max-sm:auto-cols-[calc(100vw-2*var(--spacing-gutter)-1rem)] lg:w-full lg:grid-flow-row lg:[grid-template-columns:var(--roll-cols)]"
      >
        {ordered.map(({ role, n, code, current, tenure }) => (
          <li
            key={role.id}
            data-scene-item={`role:${role.id}`}
            data-roll-item={role.id}
            data-current={current ? "" : undefined}
            className="relative min-w-0"
          >
            <p
              aria-hidden
              className="flex justify-between gap-2 px-1 pb-1.5 edge text-[0.6875rem] whitespace-nowrap text-edge-ink"
            >
              <span className="truncate">{n % 2 ? STOCK : ""}</span>
              <span>{code}</span>
            </p>
            <Link
              href={hrefFor(role.id)}
              className={cn(
                "group/frame grid aspect-[3/2] min-h-40 content-between gap-3 bg-img-lo p-4 text-img-hi ring-grease transition-shadow duration-(--duration-ui) lg:aspect-auto lg:p-3.5 xl:p-4 fine:hover:ring-2",
                compact ? "lg:min-h-32" : "lg:min-h-44"
              )}
            >
              <span className="edge text-[0.75rem] text-img-hi opacity-80">
                Frame {pad2(n)}
                <span className="sr-only">:</span>
              </span>
              <span className="grid gap-1.5">
                <span className="text-[clamp(1.5rem,1.2rem+1vw,2rem)] leading-none font-bold tracking-[-0.04em] [overflow-wrap:anywhere] lg:text-[clamp(1.25rem,0.6rem+1vw,1.75rem)]">
                  {role.company}
                </span>
                <span
                  className={cn(
                    "text-sm leading-snug font-medium",
                    compact && "lg:sr-only"
                  )}
                >
                  {role.title}
                </span>
                <span className="edge text-[0.75rem] text-img-hi opacity-80">
                  {formatMonthYear(role.startDate)} to{" "}
                  {role.endDate ? formatMonthYear(role.endDate) : "now"}
                </span>
              </span>
            </Link>
            <p
              aria-hidden
              className="flex justify-between gap-2 px-1 pt-1.5 edge text-[0.6875rem] whitespace-nowrap text-edge-ink"
            >
              <span>▸{n}</span>
              <span className="truncate">{tenure}</span>
            </p>
            {current ? (
              <span
                aria-hidden
                className="pointer-events-none absolute top-7 -right-1 -rotate-6 hand text-[0.8125rem] leading-none"
              >
                now
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
