import {
  pad2,
  productionStates,
  programLabel,
  type Program,
} from "@/flavors/device/lib/product";
import { cn } from "@/flavors/device/lib/utils";

import { ProgramLink } from "./program-link";

/**
 * The programs as a datasheet table: number, name and claim, year, state
 * and stack depth. Each row is one link; pointing at it tunes the unit.
 * `only` limits the rows while keeping each program's number in the range.
 */
export function ProgramTable({
  programs,
  only,
  className,
}: {
  programs: readonly Program[];
  only?: readonly Program[];
  className?: string;
}) {
  const rows = only ?? programs;
  return (
    <div className={cn("mt-2", className)}>
      <div
        aria-hidden
        className="hidden grid-cols-[4.5rem_minmax(0,1fr)_5rem_11rem_6rem] gap-x-6 border-b border-line py-3 label md:grid"
      >
        <span>No.</span>
        <span>Program</span>
        <span>Year</span>
        <span>State</span>
        <span className="text-right">Stack</span>
      </div>
      <ol>
        {rows.map((program) => {
          const n = programs.indexOf(program) + 1;
          const state = productionStates[program.status];
          return (
            <li key={program.slug} className="border-b border-line">
              <ProgramLink
                href={`/projects/${program.slug}`}
                slug={program.slug}
                className="group grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-4 gap-y-1 py-4 transition-colors duration-(--duration-ui) md:grid-cols-[4.5rem_minmax(0,1fr)_5rem_11rem_6rem] md:items-baseline md:gap-x-6 fine:hover:bg-raise"
              >
                <span className="pt-1 figure text-label-lg text-faint transition-colors group-hover:text-signal-ink md:pt-0">
                  {programLabel(n)}
                </span>
                <span className="min-w-0">
                  <span className="block text-lead font-medium underline decoration-transparent underline-offset-[0.25em] transition-[text-decoration-color] duration-(--duration-ui) fine:group-hover:decoration-signal">
                    {program.name}
                  </span>
                  <span className="mt-0.5 block text-sm text-soft">
                    {program.tagline}
                  </span>
                </span>
                <span className="col-start-2 flex flex-wrap items-center gap-x-4 gap-y-1 md:contents">
                  <span className="figure text-sm text-soft">
                    {program.year ?? "n/a"}
                  </span>
                  <span className="flex items-center gap-2 text-sm">
                    <span
                      aria-hidden
                      className="led"
                      data-on={program.status === "active" ? "" : undefined}
                    />
                    {state.word}
                  </span>
                  <span className="figure text-sm text-soft md:text-right">
                    {pad2(program.stack)}
                    <span className="label"> parts</span>
                  </span>
                </span>
              </ProgramLink>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
