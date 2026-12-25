import * as React from "react";
import { CARD_COUNT, cards } from "@/flavors/jacquard/content";
import { holes as numberHoles } from "@/flavors/jacquard/lib/cards";
import { cn } from "@/flavors/jacquard/lib/utils";
import { yarnClass, type Kind } from "@/flavors/jacquard/lib/weave";

import { pad2 } from "@/lib/pad2";

export type Hole = { on: boolean; kind?: Kind; title?: string };

/**
 * A punched card drawn wide: one column per hole, lacing holes at both ends.
 * A punched hole shows the yarn it lets through (or the ground); a blank is
 * a faint outline. With `data-weave-end` on each hole, pointing at the card
 * lights the same end in the cloth.
 */
export function PunchedCard({
  holes,
  className,
  ends = false,
}: {
  holes: Hole[];
  className?: string | undefined;
  /** The holes are the draft's ends, so each answers to the weave focus. */
  ends?: boolean;
}) {
  const n = Math.max(1, holes.length);
  return (
    <div
      aria-hidden
      className={cn(
        "punched relative flex h-11 items-center gap-[clamp(2px,0.35vw,6px)] rounded-[2px] border border-rule-strong bg-panel px-[clamp(1.25rem,2vw,2rem)] shadow-card",
        "before:absolute before:top-1/2 before:left-2 before:size-2.5 before:-translate-y-1/2 before:rounded-full before:border before:border-ink-faint before:bg-ground",
        "after:absolute after:top-1/2 after:right-2 after:size-2.5 after:-translate-y-1/2 after:rounded-full after:border after:border-ink-faint after:bg-ground",
        className
      )}
    >
      {holes.map((hole, i) => (
        <i
          key={i}
          data-weave-end={ends ? i : undefined}
          className={cn(
            "h-4 max-w-4 min-w-0 flex-1 rounded-[2px] border transition-[background-color,border-color] duration-(--duration-ui) ease-out",
            hole.on
              ? hole.kind
                ? cn("yarn border-transparent", yarnClass[hole.kind])
                : "border-ink-faint bg-ground shadow-[inset_0_1px_2px_rgb(0_0_0/0.45)]"
              : "border-rule bg-transparent"
          )}
          style={{ flexBasis: `${100 / n}%` }}
        />
      ))}
    </div>
  );
}

/**
 * The head of an inner page, the edition's own: the page's punched card read
 * across the top, then its number in the chain and what it is, the title,
 * a lede and a line of facts. No scene beside it: each page hangs its cloth
 * where its own layout needs it.
 */
export function CardHead({
  card,
  kicker,
  title,
  lede,
  facts,
  holes,
  ends = false,
  compact = false,
  children,
  className,
}: {
  /** The card number, or null for a page outside the chain. */
  card: number | null;
  kicker: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  facts?: React.ReactNode[];
  /** The card's holes; by default its number in binary. */
  holes?: Hole[];
  ends?: boolean;
  /**
   * A page whose subject must show on arrival (the drawdown): from `lg` the
   * title is smaller and the lede set in body type, so the head is short.
   */
  compact?: boolean;
  children?: React.ReactNode;
  className?: string;
}) {
  const own = card
    ? numberHoles(card).flatMap((on) => [{ on }, { on: false }])
    : [];
  const job = card ? cards.find((c) => c.n === card)?.job : undefined;
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[90rem] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)]",
        className
      )}
    >
      <PunchedCard
        holes={holes ?? own}
        ends={ends}
        className={holes ? undefined : "w-56"}
      />
      <div className="mt-6 grid gap-x-10 gap-y-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end print:grid-cols-1">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 label">
            {card ? (
              <span>
                Card {pad2(card)} of {pad2(CARD_COUNT)}
                {job && job !== kicker ? ` · ${job}` : ""}
              </span>
            ) : null}
            {card ? (
              <span aria-hidden className="h-px w-3.5 bg-rule-strong" />
            ) : null}
            <span>{kicker}</span>
          </p>
          <h1
            className={cn(
              "mt-3 -ml-[0.03em] text-title [overflow-wrap:anywhere]",
              compact && "lg:text-[4rem]"
            )}
          >
            {title}
          </h1>
        </div>
        {facts && facts.length > 0 ? (
          <ul className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[0.75rem] tracking-[0.04em] text-ink-soft md:justify-end md:pb-2 md:text-right print:justify-start print:text-left">
            {facts.map((fact, i) => (
              <li key={i}>{fact}</li>
            ))}
          </ul>
        ) : null}
      </div>
      {lede ? (
        <div
          className={cn(
            "mt-5 max-w-[52ch] text-lead font-medium tracking-[-0.012em]",
            compact && "lg:mt-3 lg:max-w-[72ch] lg:text-[1.0625rem]"
          )}
        >
          {lede}
        </div>
      ) : null}
      {children}
    </div>
  );
}
