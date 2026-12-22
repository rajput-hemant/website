import * as React from "react";
import { Container } from "@/flavors/maquette/components/ui/container";
import { SCALE } from "@/flavors/maquette/lib/model";
import { cn } from "@/flavors/maquette/lib/utils";

export type TitleField = { label: string; value: React.ReactNode };

/**
 * The head of a sheet off the main rooms (a test on the bench, one comment
 * card, an older board of cards, the author's door): the title and lede on
 * the left, and on the right the drawing's title block, the ruled box in a
 * sheet's corner that says which room, which sheet, its scale and its
 * facts. The rooms with a model have heads of their own.
 */
export function TitleBlock({
  room,
  sheet,
  title,
  lede,
  fields = [],
  children,
  className,
}: {
  /** The room's number and name (`06 · Comment cards`), or null off the plan. */
  room: string | null;
  /** This sheet within the room (`Card 012`, `Test 02 of 04`). */
  sheet: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  fields?: readonly TitleField[];
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <Container
      className={cn(
        "grid gap-x-12 gap-y-8 pt-[clamp(1.5rem,0.75rem+2.5vw,3rem)] lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-end",
        className
      )}
    >
      <div className="min-w-0">
        <p className="caps">
          {room ? <>Room {room} · </> : null}
          {sheet}
        </p>
        <h1 className="mt-4 -ml-[0.04em] text-[clamp(2.5rem,1.6rem+3.4vw,4.75rem)] leading-[0.98] font-light tracking-[-0.035em] [overflow-wrap:anywhere]">
          {title}
        </h1>
        {lede ? (
          <div className="mt-4 max-w-[46ch] font-display text-lead tracking-[-0.005em]">
            {lede}
          </div>
        ) : null}
        {children}
      </div>
      <dl className="mq-title-block">
        <div className="col-span-2">
          <dt className="caps">Sheet</dt>
          <dd>{sheet}</dd>
        </div>
        <div>
          <dt className="caps">Room</dt>
          <dd>{room ?? "Off the plan"}</dd>
        </div>
        <div>
          <dt className="caps">Scale</dt>
          <dd className="num">{SCALE}</dd>
        </div>
        {fields.map((field) => (
          <div key={field.label}>
            <dt className="caps">{field.label}</dt>
            <dd>{field.value}</dd>
          </div>
        ))}
      </dl>
    </Container>
  );
}
