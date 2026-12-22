import * as React from "react";
import { SceneView } from "@/flavors/timetable/components/site/scene-view";
import { TicketPoster } from "@/flavors/timetable/components/site/view-posters";
import { cn } from "@/flavors/timetable/lib/utils";

export type TicketField = { label: string; value: React.ReactNode };

/**
 * About's ticket: who travels (the passenger), on what class (the
 * headline), from where, valid from when (the first role), with the bio as
 * the conditions of travel. The stub holds the 3D ticket, which the
 * "Punch the ticket" button punches. Card stock in both themes, so it
 * keeps the day ink (the bio's rich text reads the ink tokens); it tilts
 * toward a fine pointer.
 */
export function Ticket({
  number,
  fields,
  children,
  className,
}: {
  /** The ticket number printed on the stub. */
  number: string;
  fields: TicketField[];
  /** The conditions of travel: the bio. */
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative grid overflow-hidden rounded-[10px] bg-[#f1e7cc] text-[#1b1a16] [color-scheme:light] shadow-board [--color-ink-soft:#5b5546] [--color-ink:#1b1a16] [--color-rule-strong:#1b1a16] md:grid-cols-[minmax(0,1fr)_14rem] motion:transition-transform motion:duration-300 motion:ease-out fine:hover:[transform:perspective(80rem)_rotateX(2deg)_rotateY(-3deg)]",
        className
      )}
    >
      <div className="min-w-0 p-5 sm:p-8">
        <div className="-mx-5 -mt-5 mb-6 flex items-center justify-between bg-signal px-5 py-2 font-mono text-mono-xs font-bold tracking-[0.12em] text-signal-ink uppercase sm:-mx-8 sm:-mt-8 sm:px-8">
          <span>Single · any permitted route</span>
          <span aria-hidden>➜</span>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
          {fields.map((field) => (
            <div key={field.label} className="min-w-0">
              <dt className="font-mono text-mono-xs font-semibold tracking-[0.1em] text-[#5b5546] uppercase">
                {field.label}
              </dt>
              <dd className="mt-1 text-lead leading-tight font-extrabold break-words">
                {field.value}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-7 border-t-2 border-dashed border-[#1b1a16]/25 pt-5">
          <p className="font-mono text-mono-xs font-semibold tracking-[0.1em] text-[#5b5546] uppercase">
            Conditions of travel
          </p>
          <div className="mt-2">{children}</div>
        </div>
      </div>
      <div className="relative grid content-between gap-4 border-t-2 border-dashed border-[#1b1a16]/30 p-5 md:border-t-0 md:border-l-2">
        {/* The perforation's notches. */}
        <span
          aria-hidden
          className="absolute -top-3 -left-3 size-6 rounded-full bg-ground max-md:hidden"
        />
        <span
          aria-hidden
          className="absolute -bottom-3 -left-3 size-6 rounded-full bg-ground max-md:hidden"
        />
        <p className="font-mono text-mono-xs font-semibold tracking-[0.1em] text-[#5b5546] uppercase">
          Ticket no.
          <span className="mt-1 block font-mono text-mono-sm font-bold tracking-[0.06em] text-[#1b1a16]">
            {number}
          </span>
        </p>
        <SceneView
          id="ticket"
          data={{ "data-ticket-no": number }}
          poster={<TicketPoster />}
          className="h-28 w-full max-w-48"
        />
        <button
          type="button"
          data-ticket-punch
          className="min-h-11 rounded-md border-2 border-[#1b1a16] px-3 font-mono text-mono-xs font-bold tracking-[0.08em] uppercase fine:hover:bg-[#1b1a16] fine:hover:text-[#f1e7cc]"
        >
          Punch the ticket
        </button>
      </div>
    </div>
  );
}
