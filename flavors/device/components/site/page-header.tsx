import * as React from "react";
import { Container } from "@/flavors/device/components/ui/container";
import { pages } from "@/flavors/device/content";
import { designation } from "@/flavors/device/lib/product";
import { cn } from "@/flavors/device/lib/utils";

import { getSiteIdentity } from "@/lib/data";

export type Meta = { label: string; value: React.ReactNode };

/**
 * A page's title block, set like the head of a datasheet: the section number
 * and what the page is in the product's documentation on a rule, the title,
 * the lede, and a row of figures under it.
 */
export async function PageHeader({
  href,
  kicker,
  title,
  lede,
  meta = [],
  className,
  children,
}: {
  /** The page's section in the manual, by its path. */
  href?: string;
  /** In place of the section, for pages outside the manual. */
  kicker?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  meta?: readonly Meta[];
  className?: string;
  /** A figure set to the right of the title on wide screens. */
  children?: React.ReactNode;
}) {
  const site = await getSiteIdentity();
  const page = href ? pages.find((entry) => entry.href === href) : undefined;
  return (
    <Container
      as="section"
      aria-labelledby="page-title"
      className={cn("pt-8 lg:pt-12", className)}
    >
      <p className="flex items-center justify-between gap-4 border-b border-line-strong pb-3 label">
        <span className="flex items-center gap-3">
          {page ? (
            <span className="figure text-ink">{page.section}</span>
          ) : null}
          <span>{page ? page.part : kicker}</span>
        </span>
        <span>Model {designation(site.initials)}</span>
      </p>
      <div
        className={cn(
          "grid gap-x-10 gap-y-6 pt-8 lg:grid-cols-12 lg:pt-10",
          children ? "lg:items-center" : "lg:items-end"
        )}
      >
        <div className={cn(children ? "lg:col-span-6" : "lg:col-span-7")}>
          <h1 id="page-title" className="text-title">
            {title}
          </h1>
          {lede && children ? (
            <div className="mt-6 max-w-[48ch] text-lead text-soft">{lede}</div>
          ) : null}
        </div>
        {lede && !children ? (
          <div className="max-w-[48ch] text-lead text-soft lg:col-span-5 lg:col-start-8">
            {lede}
          </div>
        ) : null}
        {children ? <div className="lg:col-span-6">{children}</div> : null}
      </div>
      {meta.length > 0 ? (
        <dl className="mt-8 grid grid-cols-2 border-t border-line sm:grid-cols-4">
          {meta.map((item) => (
            <div
              key={item.label}
              className="grid gap-1 border-b border-line py-3 pr-4 sm:border-b-0"
            >
              <dt className="label">{item.label}</dt>
              <dd className="figure text-lead">{item.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </Container>
  );
}
