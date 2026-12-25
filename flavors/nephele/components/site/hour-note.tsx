import { hourLines, unreadLine } from "@/flavors/nephele/lib/hour";
import { cn } from "@/flavors/nephele/lib/utils";

/**
 * An instrument's note of when it was read: the station's hour from the
 * visitor's clock, the same as the plates'. Before the clock is known (the
 * server's render, or a page without script) the dial is unread and the
 * note says so, naming no hour. Every shape the note can take is set in
 * the same cell, unseen, so its box is already the tallest it will be and
 * nothing below moves when the hour binder fills it. `lead` opens the
 * sentence; the note closes it.
 */
export function HourNote({
  lead,
  className,
}: {
  lead: string;
  className?: string;
}) {
  return (
    <span data-hour-note className={cn("nf-hour-note", className)}>
      <span className="print:hidden">
        {lead}{" "}
        <span data-hour-screen className="figures">
          {unreadLine}
        </span>
        .
      </span>
      <span className="hidden print:inline">
        {lead}{" "}
        <span data-hour-paper className="figures">
          {unreadLine}
        </span>
        .
      </span>
      {hourLines.map((line) => (
        <span key={line} aria-hidden className="nf-hour-reserve print:hidden">
          {lead} <span className="figures">{line}</span>.
        </span>
      ))}
    </span>
  );
}
