import * as React from "react";
import { KineticHeading } from "@/flavors/broadside/components/type/kinetic-heading";
import { cn, cssVars, fitChars } from "@/flavors/broadside/lib/utils";

import { getSiteIdentity } from "@/lib/data";

import { Container } from "./container";

export type Meta = { label: string; value: React.ReactNode };

/**
 * The head of every inner page: the running line (the sheet's number and
 * what it is), the title set huge and kinetic, a lede and the key facts. On
 * the right, optionally, the sheet itself (`side`).
 */
export async function PageHeader({
  n,
  kicker,
  title,
  lede,
  meta,
  side,
  children,
}: {
  /** The sheet number, two digits; `null` for a page off the numbering. */
  n: string | null;
  kicker: string;
  title: string;
  lede?: React.ReactNode;
  meta?: Meta[];
  side?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const site = await getSiteIdentity();
  return (
    <Container className="pt-[clamp(1.5rem,0.5rem+3vw,3.5rem)]">
      <p className="flex items-center justify-between gap-6 border-b border-line pb-3 meta">
        <span>
          {n !== null ? <>Nº {n} / </> : null}
          {kicker}
        </span>
        <span className="max-sm:hidden">{site.name}</span>
      </p>
      <div
        className={cn(
          "mt-[clamp(2rem,1rem+4vw,5rem)] grid gap-x-10 gap-y-10",
          side && "lg:grid-cols-12"
        )}
      >
        <div className={cn("min-w-0", side && "lg:col-span-7")}>
          <KineticHeading
            lines={[{ text: title }]}
            style={cssVars({ "--chars": String(fitChars(title)) })}
            className={cn(
              "relative z-20 -ml-[0.04em] text-[length:min(var(--text-display),calc(var(--span)/(var(--chars)*0.66)))] leading-[0.88] [overflow-wrap:anywhere] [--span:calc(98vw_-_2*var(--spacing-gutter))]",
              side && "lg:[--span:50vw]"
            )}
          />
          {lede ? (
            <div className="mt-8 max-w-[34ch] text-lead font-medium">
              {lede}
            </div>
          ) : null}
          {meta && meta.length > 0 ? (
            <dl className="mt-10 grid max-w-2xl grid-cols-2 gap-x-6 gap-y-5 border-t-2 border-ink pt-4 sm:grid-cols-3">
              {meta.map((item) => (
                <div key={item.label}>
                  <dt className="meta">{item.label}</dt>
                  <dd className="mt-1 text-lead leading-tight font-semibold">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
          {children}
        </div>
        {side ? <div className="min-w-0 lg:col-span-5">{side}</div> : null}
      </div>
    </Container>
  );
}
