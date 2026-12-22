import type * as React from "react";
import { Knob, type KnobItem } from "@/flavors/surface/components/knob/knob";
import { KnobReadout } from "@/flavors/surface/components/knob/knob-readout";
import { Legend, LegendRow } from "@/flavors/surface/components/ui/primitives";
import { cn } from "@/flavors/surface/lib/utils";

/**
 * The head of a channel that has its own layout (the console, the
 * talkback, the effects rack, the track sheet): the channel legend row,
 * the title and lede, and anything that sits to the right of them.
 */
export function ChannelHead({
  ch,
  name,
  aside,
  title,
  lede,
  extra,
}: {
  ch: string;
  name: string;
  aside?: React.ReactNode;
  title: React.ReactNode;
  lede?: React.ReactNode;
  extra?: React.ReactNode;
}) {
  return (
    <header className="grid gap-x-10 gap-y-3 pt-6 pb-5 md:pt-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
      <div className="seam-b flex flex-wrap justify-between gap-x-4 gap-y-1.5 pb-3 lg:col-span-2">
        <Legend>
          <LegendRow parts={[`Channel ${ch}`, name]} />
        </Legend>
        {aside && <Legend>{aside}</Legend>}
      </div>
      <div>
        <h1 className="-ml-[0.03em] text-h2 tracking-[-0.018em]">{title}</h1>
        {lede && <p className="mt-3 max-w-[58ch] text-ink-2">{lede}</p>}
      </div>
      {extra}
    </header>
  );
}

/** The selector knob and its LCD as one module, for a channel's side rail. */
export function KnobModule({
  items,
  unit,
  label,
  initial,
  empty,
  className,
}: {
  items: readonly KnobItem[];
  unit: string;
  label: string;
  initial?: number | undefined;
  empty?: boolean | undefined;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mod grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] items-center gap-3.5 p-3.5",
        className
      )}
    >
      <Knob
        items={items}
        initial={initial}
        label={label}
        mode="item"
        className="w-full"
      />
      <KnobReadout
        items={items}
        unit={unit}
        initial={initial}
        empty={empty}
        compact
        className="min-w-0"
      />
    </div>
  );
}

/**
 * A channel's right rail: sticky on wide screens and never taller than the
 * space between the header and the select bank, so its last module (a
 * tape, a chart, a cue list) can fill what is left.
 */
export function Rail({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <aside
      aria-label={label}
      data-print="hide"
      className={cn(
        "flex min-w-0 flex-col gap-4 max-lg:order-first lg:sticky lg:top-[calc(var(--header-height)+1rem)] lg:max-h-[calc(100svh-var(--header-height)-var(--bank-height)-2rem)]",
        className
      )}
    >
      {children}
    </aside>
  );
}

/** The two-column body of a channel page: the content, then its rail. */
export function ChannelBody({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19.5rem]">
      {children}
    </div>
  );
}
