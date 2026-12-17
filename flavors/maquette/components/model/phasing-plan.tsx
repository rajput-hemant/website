import {
  phaseDates,
  type PhasingPlan as Plan,
} from "@/flavors/maquette/lib/model";
import { cn, cssVars } from "@/flavors/maquette/lib/utils";

/**
 * The phasing plan: every role as a dated phase on one axis from the first
 * start to now, one hairline per month. The current phase is basswood.
 * Rows are 24px so each phase's link meets the minimum target size.
 */
export function PhasingPlan({
  plan,
  hrefFor,
  items = true,
  className,
}: {
  plan: Plan;
  /** Whether pointing at a phase lifts its slab: only where slabs stand on the model. */
  items?: boolean;
  /** Where a phase's name links, by role id. */
  hrefFor?: (id: string) => string;
  className?: string;
}) {
  // On a phone each phase takes two lines: its name and dates, then its bar
  // across the full width, so the dates stay at 11px and the bars stay long.
  const row =
    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2.5 sm:grid-cols-[7rem_minmax(0,1fr)_7.75rem] sm:gap-x-3";
  return (
    <div className={cn("min-w-0", className)}>
      <div aria-hidden className={cn(row, "h-4.5 num")}>
        <span className="max-sm:hidden" />
        <div className="relative h-4.5 border-b border-line max-sm:col-span-2">
          {plan.ticks.map((tick, i) => (
            <span
              key={tick.label}
              style={cssVars({ "--at": `${(tick.at * 100).toFixed(2)}%` })}
              className={cn(
                "absolute bottom-1 left-(--at) whitespace-nowrap max-sm:text-[11px]",
                !tick.phone && "max-sm:hidden",
                i === 0
                  ? ""
                  : i === plan.ticks.length - 1
                    ? "-translate-x-full"
                    : "-translate-x-1/2"
              )}
            >
              {tick.label}
            </span>
          ))}
        </div>
        <span className="max-sm:hidden" />
      </div>
      <ol className="max-sm:mt-1">
        {plan.phases.map((phase) => {
          const name = (
            <span className="font-display text-[0.8125rem] leading-none font-medium whitespace-nowrap max-sm:text-xs">
              {phase.role.company}
            </span>
          );
          return (
            <li
              key={phase.role.id}
              data-scene-item={items ? `role:${phase.role.id}` : undefined}
              className={cn(row, "max-sm:py-1 sm:h-6")}
            >
              {hrefFor ? (
                <a
                  href={hrefFor(phase.role.id)}
                  className="flex min-h-6 min-w-0 items-center overflow-hidden fine:hover:text-cut"
                >
                  {name}
                </a>
              ) : (
                name
              )}
              <span
                style={cssVars({
                  "--s": `${(phase.start * 100).toFixed(2)}%`,
                  "--w": `${(phase.span * 100).toFixed(2)}%`,
                  "--months": String(plan.months),
                })}
                className="phase-track relative h-6 max-sm:col-span-2 max-sm:row-start-2 max-sm:h-4"
              >
                <span
                  className={cn(
                    "absolute top-2 left-(--s) h-2 w-(--w) border shadow-[0_3px_5px_-3px_var(--color-shade)] max-sm:top-1",
                    phase.current
                      ? "border-wood bg-wood"
                      : "border-piece-edge bg-piece"
                  )}
                />
              </span>
              <span className="text-right num text-[11px] leading-none whitespace-nowrap max-sm:col-start-2 max-sm:row-start-1 sm:text-[10.5px]">
                <span className="sr-only">
                  Phase {phase.n}, {phase.role.title},{" "}
                </span>
                {phaseDates(phase.role)}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
