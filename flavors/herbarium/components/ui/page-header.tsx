import * as React from "react";
import { cn } from "@/flavors/herbarium/lib/utils";

import { Container } from "./container";

export type Meta = { label: string; value: React.ReactNode };

/**
 * The head of an inner page, set like the title page of a flora: what the
 * page is in the herbarium as a label, the title, a lede and the key facts
 * as a ruled list. `aside` takes the right-hand columns on wide screens (a
 * specimen sheet, say); without it the text keeps a reading measure.
 */
export function PageHeader({
  label,
  title,
  lede,
  meta,
  aside,
  children,
  className,
}: {
  label: React.ReactNode;
  title: React.ReactNode;
  lede?: React.ReactNode;
  meta?: readonly Meta[];
  aside?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <Container
      as="header"
      className={cn(
        "grid gap-x-10 gap-y-10 pt-[clamp(2.5rem,1.5rem+3vw,5rem)]",
        aside ? "lg:grid-cols-12" : null,
        className
      )}
    >
      <div className={cn("min-w-0", aside ? "lg:col-span-5" : "max-w-[60rem]")}>
        <p className="label">{label}</p>
        <h1 className="mt-5 text-title">{title}</h1>
        {lede ? (
          <div className="mt-6 max-w-[38ch] text-lead text-soft">{lede}</div>
        ) : null}
        {meta && meta.length > 0 ? (
          <dl className="mt-8 grid max-w-[34rem] border-t border-line-strong">
            {meta.map((item) => (
              <div
                key={item.label}
                className="grid grid-cols-[8.5rem_minmax(0,1fr)] items-baseline gap-4 border-b border-line py-2.5"
              >
                <dt className="label">{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {children}
      </div>
      {aside ? <div className="min-w-0 lg:col-span-7">{aside}</div> : null}
    </Container>
  );
}
