import type * as React from "react";
import Link from "next/link";
import { linkClass } from "@/flavors/enfilade/components/primitives/link-class";
import { hangPlan } from "@/flavors/enfilade/lib/gallery";
import { markerAt, markerPlan } from "@/flavors/enfilade/lib/objects";
import { cn, cssVars } from "@/flavors/enfilade/lib/utils";

import type { Experience } from "@/lib/data/types";
import { formatMonthYear, formatTenure } from "@/lib/format";

const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

/**
 * The chronology wall a retrospective opens with: each role on one line,
 * its years drawn to scale on a shared axis, newest first,
 * straight after the entrance; it covers the rooms behind it.
 */
export function Chronology({
  experience,
  full = false,
  marker,
}: {
  experience: readonly Experience[];
  /** On /work every row links to its notes below; on home to /work. */
  full?: boolean;
  /** An object stood on the rail (the docent's marker on /work): the rows then light by `--at`. */
  marker?: React.ReactNode;
}) {
  const today = new Date();
  const { rows, years } = hangPlan(experience, today);
  const marked = marker !== undefined && rows.length > 0;
  const plan = markerPlan(experience, today);
  return (
    <section
      id="chronology"
      aria-labelledby="chronology-heading"
      className="relative bg-ground py-section"
    >
      <div
        data-chronology={marked ? "" : undefined}
        className="mx-auto w-full max-w-[100rem] px-gutter"
        style={
          marked
            ? cssVars({ "--at": String(markerAt(plan, plan.end)) })
            : undefined
        }
      >
        <div className="grid items-end gap-6 border-b border-line-strong pb-5 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <p className="smallcaps">The chronology wall</p>
            <h2 id="chronology-heading" className="mt-4 text-h2">
              {full ? "Every role, to scale" : "Experience"}
            </h2>
          </div>
          {full ? null : (
            <Link
              href="/work"
              className={`justify-self-start text-soft sm:justify-self-end ${linkClass}`}
            >
              The full chronology
            </Link>
          )}
        </div>
        {rows.length === 0 ? (
          <p className="py-6 text-soft">No roles are on the wall yet.</p>
        ) : null}
        {marked ? marker : null}
        <div
          aria-hidden
          className="relative mt-4 hidden h-5 md:ml-[calc(40%+1.5rem)] md:block"
        >
          {years.map(({ year, at }) => (
            <span
              key={year}
              style={{ left: pct(at) }}
              className="absolute top-0 -translate-x-1/2 smallcaps"
            >
              {year}
            </span>
          ))}
        </div>
        <ol>
          {rows.map(({ role, from, to, current }) => (
            <li
              key={role.id}
              className={cn("border-b border-line", marked && "chrono-row")}
              style={
                marked
                  ? cssVars({ "--from": String(from), "--to": String(to) })
                  : undefined
              }
            >
              <Link
                href={full ? `#${role.id}` : `/work#${role.id}`}
                className="group grid gap-x-6 gap-y-2 py-4 md:grid-cols-[40%_minmax(0,1fr)] md:items-center"
              >
                <span className="grid gap-0.5">
                  <span
                    className={cn(
                      "font-display text-[1.75rem] leading-tight transition-colors duration-(--duration-ui) fine:group-hover:text-patina",
                      marked && "chrono-name"
                    )}
                  >
                    {role.company}
                  </span>
                  <span className="text-sm text-soft">
                    {role.title}
                    <span aria-hidden> · </span>
                    <span className="sr-only">, </span>
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"}
                    <span aria-hidden> · </span>
                    <span className="sr-only">, </span>
                    {formatTenure(role.startDate, role.endDate ?? new Date())}
                  </span>
                </span>
                <span
                  aria-hidden
                  className={cn("relative block h-7", marked && "chrono-track")}
                >
                  {years.map(({ year, at }) => (
                    <span
                      key={year}
                      style={{ left: pct(at) }}
                      className="absolute inset-y-0 w-px bg-line max-md:hidden"
                    />
                  ))}
                  <span
                    style={{
                      left: pct(from),
                      width: pct(Math.max(0.01, to - from)),
                    }}
                    data-current={current ? "" : undefined}
                    className={cn(
                      "absolute top-1/2 h-2 -translate-y-1/2",
                      marked
                        ? "chrono-bar"
                        : "bg-ink/70 transition-colors duration-(--duration-ui) data-current:bg-patina fine:group-hover:bg-patina"
                    )}
                  />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
