import * as React from "react";
import { cn } from "@/flavors/enfilade/lib/utils";

import { Container } from "./container";

export type Meta = { label: string; value: React.ReactNode };

/**
 * The wall text at the door of every room: the gallery's numeral and what
 * the room holds, the title, a lede and the facts set like a label's
 * tombstone lines. `aside` hangs beside it on wide screens (a drawn room, a
 * stage) and under it on narrow ones.
 */
export function PageHeader({
  gallery,
  room,
  title,
  lede,
  meta,
  aside,
  children,
}: {
  /** The room's numeral on the floor plan, or null for a room off it. */
  gallery: string | null;
  room: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  meta?: Meta[];
  aside?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <Container
      className={cn(
        "grid gap-x-16 gap-y-10 pt-[clamp(2.5rem,1.5rem+4vw,6rem)]",
        aside && "lg:grid-cols-12 lg:items-end"
      )}
    >
      <div className={cn("min-w-0", aside && "lg:col-span-6")}>
        <p className="smallcaps">
          {gallery !== null ? (
            <>
              Gallery{" "}
              <span className="numeral-italic text-[1.0625rem] tracking-normal normal-case">
                {gallery}
              </span>{" "}
              <span aria-hidden>·</span>{" "}
            </>
          ) : null}
          {room}
        </p>
        <h1 className="mt-6 -ml-[0.04em] text-display [overflow-wrap:anywhere]">
          {title}
        </h1>
        {lede ? (
          <div className="mt-8 max-w-[38ch] text-lead text-soft">{lede}</div>
        ) : null}
        {meta && meta.length > 0 ? (
          <dl className="mt-10 grid max-w-2xl grid-cols-2 gap-x-8 gap-y-5 border-t border-line pt-5 sm:grid-cols-3">
            {meta.map((item) => (
              <div key={item.label}>
                <dt className="smallcaps">{item.label}</dt>
                <dd className="mt-1.5 font-medium">{item.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {children}
      </div>
      {aside ? <div className="min-w-0 lg:col-span-6">{aside}</div> : null}
    </Container>
  );
}
