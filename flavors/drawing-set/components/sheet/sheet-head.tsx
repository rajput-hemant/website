import type * as React from "react";
import { SplitHeading } from "@/flavors/drawing-set/components/motion/split-heading";
import { cn } from "@/flavors/drawing-set/lib/utils";

export type SheetFact = { label: string; value: React.ReactNode };

/**
 * The head of an inner sheet. A drawing does not open with a poster
 * headline: it has a ruled strip naming the sheet and the kind of drawing,
 * the drawing title, and the general notes beside it. So the title is set
 * at a working size, the lede is a numbered note in the right-hand columns,
 * and the facts are a short schedule under it. Every inner page uses it,
 * inside the same gutter as its body, so title, notes and content share one
 * left edge.
 */
export function SheetHead({
  sheet,
  kind,
  title,
  note,
  facts,
  aside,
  className,
}: {
  /** The sheet number, e.g. "02". */
  sheet: string;
  /** What kind of drawing this sheet is, e.g. "Chain dimension". */
  kind: string;
  title: React.ReactNode;
  /** The general note: the page's lede. */
  note?: React.ReactNode;
  facts?: SheetFact[];
  /** Right end of the strip, e.g. a revision or a scale. */
  aside?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("pt-8 md:pt-12", className)}>
      <p className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-y border-line py-2 font-mono text-mono-xs tracking-[0.08em] text-ink-soft uppercase">
        <span>
          <span className="text-ink">Sheet {sheet}</span>
          <span aria-hidden className="mx-2 text-line-strong">
            /
          </span>
          {kind}
        </span>
        {aside ? <span className="tabular-nums">{aside}</span> : null}
      </p>
      <div className="mt-8 grid gap-x-6 gap-y-8 lg:grid-cols-12 lg:items-end">
        <SplitHeading
          as="h1"
          className="-ml-[0.03em] font-display text-[clamp(2.75rem,1.4rem+4.2vw,5.75rem)] leading-[0.86] font-[540] tracking-[-0.016em] text-balance break-words uppercase [font-stretch:62%] lg:col-span-7"
        >
          {title}
        </SplitHeading>
        {note || facts?.length ? (
          <div className="grid gap-5 lg:col-span-5 lg:col-start-8">
            {note ? (
              <div className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3">
                <span
                  aria-hidden
                  className="pt-1 font-mono text-mono-xs tracking-[0.08em] text-accent"
                >
                  N.1
                </span>
                <div className="max-w-[29rem] text-[1.0625rem] leading-[1.5] font-[340] text-ink">
                  {note}
                </div>
              </div>
            ) : null}
            {facts?.length ? (
              <dl className="grid grid-cols-[max-content_minmax(0,1fr)] border-t border-line font-mono text-mono-xs tracking-[0.08em] uppercase sm:ml-[3.0625rem]">
                {facts.map((fact) => (
                  <div key={fact.label} className="contents">
                    <dt className="border-b border-line py-2 pr-6 text-ink-faint">
                      {fact.label}
                    </dt>
                    <dd className="border-b border-line py-2 text-ink">
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        ) : null}
      </div>
    </header>
  );
}

/** The sheet body's width and gutter, the same as the head's. */
export const sheetGutter = "mx-auto w-full max-w-[88rem] px-gutter";
