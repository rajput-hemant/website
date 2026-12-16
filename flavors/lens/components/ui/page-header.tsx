import * as React from "react";
import { cn } from "@/flavors/lens/lib/utils";

import { Container } from "./container";

export type Meta = { label: string; value: React.ReactNode };

/**
 * The head of every inner page: the plate it is, the title in large light
 * type, a lede and the key facts as a row of readouts. On the right, when
 * the page has one, the bench with its glass.
 */
export function PageHeader({
  plate,
  kicker,
  title,
  lede,
  meta,
  bench,
  children,
}: {
  /** The page's plate number, e.g. "02", or null for a page off the index. */
  plate: string | null;
  kicker: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  meta?: Meta[];
  /** A `<Bench>`, sized by this header. */
  bench?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <Container
      className={cn(
        "grid gap-x-16 gap-y-8 pt-[clamp(2.5rem,1rem+5vw,6rem)]",
        bench && "lg:grid-cols-12 lg:items-end"
      )}
    >
      <div className={cn("min-w-0", bench && "lg:col-span-7")}>
        <p className="flex flex-wrap items-baseline gap-x-3 micro">
          {plate !== null ? (
            <span className="text-ink">Plate {plate}</span>
          ) : null}
          <span aria-hidden className="h-px w-8 self-center bg-line-strong" />
          <span>{kicker}</span>
        </p>
        <h1 className="mt-6 -ml-[0.05em] text-display [overflow-wrap:anywhere]">
          {title}
        </h1>
        {lede ? (
          <div className="mt-8 max-w-[40ch] text-lead text-soft">{lede}</div>
        ) : null}
        {meta && meta.length > 0 ? (
          <dl className="mt-10 grid max-w-2xl grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
            {meta.map((item) => (
              <div key={item.label} className="border-t border-line pt-3">
                <dt className="micro">{item.label}</dt>
                <dd className="mt-1.5 text-[0.9375rem]">{item.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {children}
      </div>
      {bench ? (
        <div className="-mx-gutter min-w-0 lg:col-span-5 lg:mx-0">
          <div className="aspect-[5/4] w-full lg:aspect-square">{bench}</div>
        </div>
      ) : null}
    </Container>
  );
}
