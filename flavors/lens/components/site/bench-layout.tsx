import * as React from "react";
import { Container } from "@/flavors/lens/components/ui/container";

/**
 * Text on the left, the bench held in view on the right while the text
 * scrolls past it. On a phone the bench sits between the head and the rest,
 * as a square. Its section drives the glass's turn with scroll.
 */
export function BenchLayout({
  head,
  bench,
  children,
}: {
  head: React.ReactNode;
  /** A `<Bench className="size-full">`. */
  bench: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Container
      data-scene-section
      className="grid gap-x-16 lg:grid-cols-12 lg:grid-rows-[auto_1fr]"
    >
      <div className="min-w-0 pt-[clamp(2.5rem,1rem+5vw,6rem)] lg:col-span-6 lg:row-start-1">
        {head}
      </div>
      <div className="-mx-gutter mt-12 lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:mt-0">
        <div className="aspect-square max-h-[38rem] w-full lg:sticky lg:top-0 lg:aspect-auto lg:h-svh lg:max-h-none">
          {bench}
        </div>
      </div>
      <div className="min-w-0 pb-[clamp(3rem,1rem+6vw,7rem)] lg:col-span-6 lg:row-start-2">
        {children}
      </div>
    </Container>
  );
}

/** The micro line over a page title: its plate number, a hairline, its second name. */
export function Kicker({
  plate,
  children,
}: {
  plate: string;
  children: React.ReactNode;
}) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-3 micro">
      <span className="text-ink">{plate}</span>
      <span aria-hidden className="h-px w-8 self-center bg-line-strong" />
      <span>{children}</span>
    </p>
  );
}
