import { eventGlyph } from "@/flavors/fiducial/lib/chamber/drawing";
import type { ChamberEvent } from "@/flavors/fiducial/lib/chamber/events";
import { cn } from "@/flavors/fiducial/lib/utils";

/**
 * One event on its own, as the scanner's sketch of it: the beam, the
 * vertex and its tracks at rest, drawn from the same model as the plate.
 */
export function EventGlyph({
  event,
  className,
}: {
  event: ChamberEvent;
  className?: string;
}) {
  return (
    <svg
      viewBox="-20 -20 40 40"
      aria-hidden
      focusable="false"
      className={cn("fd-glyph", className)}
    >
      {eventGlyph(event).map((d, i) => (
        <path key={i} d={d} className={i === 0 ? "fd-glyph-beam" : undefined} />
      ))}
      <circle cx="-5" r="1.3" className="fd-glyph-vertex" />
      <circle cx="-5" r="7.5" pathLength={1} className="fd-glyph-ring" />
    </svg>
  );
}
