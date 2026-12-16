import * as React from "react";
import { pageFor } from "@/flavors/almanac/content";
import { roman } from "@/flavors/almanac/lib/almanac";
import { cn } from "@/flavors/almanac/lib/utils";

import { Container } from "./container";

export type Meta = { label: string; value: React.ReactNode };

/**
 * The head of every inner page, set like an almanac's plate: the running
 * head (plate number and what the page is), the title under the thick and
 * thin rule, a lede and the page's figures as a small table. `aside` takes
 * the plate itself or another figure on wide screens.
 */
export function PageHeader({
  href,
  kicker,
  title,
  lede,
  meta,
  aside,
  children,
}: {
  /** The page this heads, for its plate number; omit for pages off the almanac. */
  href?: string;
  /** Overrides the running head after the plate number. */
  kicker?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  meta?: Meta[];
  aside?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const page = href ? pageFor(href) : null;
  const head = kicker ?? page?.part ?? "";
  return (
    <Container
      className={cn(
        "grid gap-x-14 gap-y-10 pt-[clamp(1.75rem,1rem+2.4vw,3.25rem)]",
        aside && "lg:grid-cols-12 lg:items-start"
      )}
    >
      <div className={cn("min-w-0", aside && "lg:col-span-6 xl:col-span-5")}>
        <p className="caps">
          {page && page.plate > 0 ? (
            <>
              Plate {roman(page.plate)} <span aria-hidden>·</span>{" "}
            </>
          ) : null}
          {head}
        </p>
        <h1 className="rule-double mt-3 text-display [overflow-wrap:anywhere]">
          {title}
        </h1>
        {lede ? (
          <div className="mt-6 max-w-[34ch] italic-serif text-[clamp(1.3125rem,1.1rem+0.6vw,1.625rem)] leading-[1.32] text-soft">
            {lede}
          </div>
        ) : null}
        {meta && meta.length > 0 ? (
          <dl className="mt-8 grid max-w-xl border-t border-line-strong">
            {meta.map((item) => (
              <div
                key={item.label}
                className="grid grid-cols-[minmax(7rem,40%)_minmax(0,1fr)] items-baseline gap-4 border-b border-line py-2"
              >
                <dt className="caps">{item.label}</dt>
                <dd className="figures">{item.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {children}
      </div>
      {aside ? (
        <div className="min-w-0 lg:col-span-6 xl:col-span-7">{aside}</div>
      ) : null}
    </Container>
  );
}
