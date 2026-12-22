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
    <header className="grid gap-x-10 gap-y-4 pt-6 pb-6 md:pt-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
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
        "mod grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] items-center gap-4 p-4",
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
        className="min-w-0"
      />
    </div>
  );
}
