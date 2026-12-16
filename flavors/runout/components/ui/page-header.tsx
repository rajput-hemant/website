import * as React from "react";
import { cn } from "@/flavors/runout/lib/utils";

import { Container } from "./container";

export type Meta = { label: string; value: React.ReactNode };

/**
 * The head of every inner page, set like the back of a sleeve: the label
 * and the page's number in mono, a light title, a lede and the facts in a
 * credits row. `aside` takes the right-hand columns on wide screens.
 */
export function PageHeader({
  number,
  kicker,
  title,
  lede,
  meta,
  aside,
  children,
}: {
  /** The page's place in the label's index, or null for a page off it. */
  number: number | null;
  kicker: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  meta?: Meta[];
  aside?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <Container
      className={cn(
        "grid gap-x-12 gap-y-10 pt-[clamp(2.5rem,1.5rem+4vw,6rem)]",
        aside ? "lg:grid-cols-12 lg:items-end" : null
      )}
    >
      <div className={cn("min-w-0", aside ? "lg:col-span-6" : null)}>
        <p className="mono">
          {number !== null ? (
            <>
              <span className="text-ink">
                {String(number).padStart(2, "0")}
              </span>{" "}
              <span aria-hidden>/</span>{" "}
            </>
          ) : null}
          {kicker}
        </p>
        <h1 className="mt-6 -ml-[0.05em] text-display [overflow-wrap:anywhere]">
          {title}
        </h1>
        {lede ? (
          <div className="mt-8 max-w-[38ch] text-lead text-soft">{lede}</div>
        ) : null}
        {meta && meta.length > 0 ? (
          <dl className="mt-10 grid max-w-2xl grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-4 sm:grid-cols-3">
            {meta.map((item) => (
              <div key={item.label}>
                <dt className="mono">{item.label}</dt>
                <dd className="mt-1 text-sm">{item.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {children}
      </div>
      {aside ? <div className="min-w-0 lg:col-span-6">{aside}</div> : null}
    </Container>
  );
}
