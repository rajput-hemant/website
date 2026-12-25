"use client";

import * as React from "react";
import { cn } from "@/flavors/device/lib/utils";

/** How long a torn ticket takes to leave, ms; it is removed after. */
const TEAR_MS = 900;

/**
 * The desk's ticket printer: the unit's paper slot, and the ticket rising
 * out of it, printed with what the visitor types as they type it (the
 * newest line at the slot's mouth, the paper pushed up as it grows, in a
 * fixed box, so nothing on the page moves; past the box's top the oldest
 * lines are out of sight). On send the ticket is torn
 * off along its perforation and drops away, and a fresh stub feeds out
 * with the next number. Decorative: the field itself holds the text.
 */
export function TicketPrinter({
  number,
  text,
  torn,
  onTorn,
}: {
  /** The number the ticket being filed will take. */
  number: string;
  /** What the visitor has typed so far. */
  text: string;
  /** The text of the ticket just sent, while it is torn away. */
  torn: string | null;
  onTorn: () => void;
}) {
  React.useEffect(() => {
    if (torn === null) return;
    const timer = window.setTimeout(onTorn, TEAR_MS);
    return () => window.clearTimeout(timer);
  }, [torn, onTorn]);
  return (
    <div aria-hidden data-ticket-printer className="printer">
      <div className="printer-slot">
        <span className="flex items-center gap-2">
          <span className="led" data-on="" />
          Ticket printer
        </span>
        <span>Desk</span>
      </div>
      <div className="printer-mouth">
        {torn !== null ? (
          <Paper number={number} text={torn} className="printer-torn" />
        ) : null}
        <Paper
          number={number}
          text={text}
          className={cn(torn !== null && "printer-fresh")}
        />
      </div>
    </div>
  );
}

function Paper({
  number,
  text,
  className,
}: {
  number: string;
  text: string;
  className?: string;
}) {
  return (
    <div className={cn("printer-paper", className)}>
      <p className="printer-head">
        <span>Ticket No. {number}</span>
        <span>{text.length > 0 ? "Printing" : "Ready"}</span>
      </p>
      {text.length > 0 ? <p className="printer-text">{text}</p> : null}
    </div>
  );
}
