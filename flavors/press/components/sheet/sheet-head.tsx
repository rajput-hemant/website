import * as React from "react";
import { Overprint } from "@/flavors/press/components/print/overprint";
import { SHEET_COUNT } from "@/flavors/press/content";
import { cn } from "@/flavors/press/lib/utils";

import { pad2 } from "@/lib/pad2";

export type Fact = { label: string; value: React.ReactNode };

/**
 * The head of an inner sheet, set the way a printer slugs a job: one rule
 * across the measure with the sheet number at the left and the job's facts
 * run in after it, then the title in two plates across the full measure,
 * then a lede hung from the right third. No figure beside it: the press
 * lives in the gripper rail.
 */
export function SheetHead({
  sheet,
  job,
  title,
  lede,
  facts = [],
  children,
  className,
}: {
  /** The sheet number, or null for a page outside the set. */
  sheet: number | null;
  /** What this sheet is in print terms. */
  job: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  facts?: Fact[];
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 border-b border-ink pb-2 slug">
        <span className="text-ink">
          {sheet ? (
            <>
              Sheet {pad2(sheet)} of {pad2(SHEET_COUNT)} &nbsp;/&nbsp;{" "}
            </>
          ) : null}
          {job}
        </span>
        {facts.length > 0 ? (
          <dl className="contents">
            {facts.map((fact) => (
              <div key={fact.label} className="flex items-baseline gap-2">
                <dt>{fact.label}</dt>
                <dd className="font-semibold text-ink">{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
      <Overprint
        as="h1"
        data-register
        data-scene-item="register"
        className="mt-6 -ml-[0.04em] cursor-crosshair pb-[0.08em] text-display [overflow-wrap:anywhere]"
      >
        {title}
      </Overprint>
      {lede ? (
        <div className="mt-6 max-w-[40ch] text-[clamp(1.1875rem,1rem+0.7vw,1.5rem)] leading-[1.22] font-medium tracking-[-0.012em] lg:ml-[33%]">
          {lede}
        </div>
      ) : null}
      {children}
    </div>
  );
}
