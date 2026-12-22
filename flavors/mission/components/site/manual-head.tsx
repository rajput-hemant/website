import * as React from "react";
import { cn } from "@/flavors/mission/lib/utils";

/**
 * The head of a manual sheet: the section number set large in the margin
 * like a thumb index, the running head (what the sheet is in the flight
 * plan), the title and a lede, and on the right the sheet's own block of
 * facts, ruled like a revision box. No figure: each page carries its figure
 * in its own body, where it does work.
 */
export function ManualHead({
  section,
  numbered = true,
  job,
  title,
  lede,
  facts = [],
  children,
  className,
}: {
  /** `2.0`, or a sub-sheet such as `2.4`. */
  section: string;
  /** False for a sheet outside the plan's numbering, such as the owner's. */
  numbered?: boolean;
  /** The running head: what this sheet is in the flight plan. */
  job: React.ReactNode;
  title: React.ReactNode;
  lede?: React.ReactNode;
  /** Short facts for the sheet block, label then value. */
  facts?: { label: string; value: React.ReactNode }[];
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "mx-auto grid w-full max-w-[90rem] gap-x-6 gap-y-6 px-gutter pt-[clamp(1.5rem,1rem+2vw,2.75rem)] md:grid-cols-12",
        className
      )}
    >
      <p
        aria-hidden
        className="hidden font-mono text-[clamp(3rem,2rem+3vw,5.25rem)] leading-[0.8] font-semibold tracking-[-0.06em] text-signal md:col-span-2 md:block"
      >
        {section}
      </p>
      <div className="min-w-0 md:col-span-7 xl:col-span-6">
        <p className="flex flex-wrap gap-x-3.5 gap-y-1 label text-ink-soft">
          <b className="font-semibold text-signal md:hidden">{section}</b>
          {numbered ? (
            <span className="sr-only">Section {section}, </span>
          ) : null}
          <span>{job}</span>
        </p>
        <h1 className="mt-3 -ml-[0.04em] text-title [overflow-wrap:anywhere]">
          {title}
        </h1>
        {lede ? (
          <div className="mt-5 max-w-[46ch] text-lead font-medium tracking-[-0.01em] text-ink-soft">
            {lede}
          </div>
        ) : null}
        {children}
      </div>
      {facts.length > 0 ? (
        <dl className="grid self-end border-t-2 border-ink font-mono text-[0.6875rem] leading-[1.3] tracking-[0.04em] uppercase md:col-span-3 xl:col-span-3 xl:col-start-10">
          {facts.map((fact) => (
            <div
              key={fact.label}
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 border-b border-rule py-1.5"
            >
              <dt className="text-ink-faint">{fact.label}</dt>
              <dd className="text-right font-semibold text-ink">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </header>
  );
}
