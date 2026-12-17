import * as React from "react";
import { cn } from "@/flavors/benchlight/lib/utils";

import { Container } from "./container";

export type Meta = { label: string; value: React.ReactNode };

/**
 * The head of every inner page, set like a sample book's section leaf:
 * its part of the book, the title, a lede and the key facts. `aside`
 * (usually a key or a note) sits on the right from lg.
 */
export function PageHeader({
  part,
  title,
  lede,
  meta,
  aside,
  children,
}: {
  part: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  meta?: readonly Meta[];
  aside?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <Container
      className={cn(
        "grid gap-x-12 gap-y-10 pt-[clamp(2.5rem,1rem+4vw,5rem)] print:pt-0",
        // On paper the aside stands beside the entry at any width, so the
        // head and the page's first figure share the first sheet.
        aside &&
          "lg:grid-cols-12 lg:items-start print:grid-cols-12 print:items-start print:gap-x-8"
      )}
    >
      <div className={cn("min-w-0", aside && "lg:col-span-6 print:col-span-6")}>
        <p className="label">{part}</p>
        <h1 className="mt-5 -ml-[0.05em] text-title [overflow-wrap:anywhere]">
          {title}
        </h1>
        {lede ? (
          <div className="mt-7 max-w-[34ch] text-lead text-soft">{lede}</div>
        ) : null}
        {meta && meta.length > 0 ? (
          <dl className="mt-10 grid max-w-2xl grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-5 sm:grid-cols-3">
            {meta.map((item) => (
              <div key={item.label}>
                <dt className="label">{item.label}</dt>
                <dd className="mt-1.5 font-medium figures">{item.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {children}
      </div>
      {aside ? (
        <div className="min-w-0 lg:col-span-6 lg:col-start-7 print:col-span-6 print:col-start-7">
          {aside}
        </div>
      ) : null}
    </Container>
  );
}
