import * as React from "react";
import { cn } from "@/flavors/kiln/lib/utils";

import { Container } from "./container";

export type Meta = { label: string; value: React.ReactNode };

/**
 * The head of every inner page: the room of the studio it is, the title, a
 * lede and the key facts as a ruled caption. An optional `aside` (a stage,
 * a test tile) sits on the right from lg up.
 */
export function PageHeader({
  room,
  title,
  lede,
  meta,
  aside,
  children,
}: {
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
        "grid gap-x-14 gap-y-10 pt-[clamp(2.25rem,1rem+3.4vw,4.5rem)]",
        aside && "lg:grid-cols-12 lg:items-end"
      )}
    >
      <div className={cn("min-w-0", aside && "lg:col-span-7")}>
        <p className="label">
          Kiln Book <span aria-hidden>·</span> {room}
        </p>
        <h1 className="mt-5 -ml-[0.04em] text-display [overflow-wrap:anywhere]">
          {title}
        </h1>
        {lede ? (
          <div className="mt-7 max-w-[38ch] text-lead text-soft">{lede}</div>
        ) : null}
        {meta && meta.length > 0 ? (
          <dl className="mt-10 grid max-w-2xl grid-cols-2 gap-x-6 gap-y-5 border-t border-line-strong pt-4 sm:grid-cols-3">
            {meta.map((item) => (
              <div key={item.label}>
                <dt className="label">{item.label}</dt>
                <dd className="mt-1 font-display text-[1.375rem] leading-tight font-medium figures">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {children}
      </div>
      {aside ? <div className="min-w-0 lg:col-span-5">{aside}</div> : null}
    </Container>
  );
}
