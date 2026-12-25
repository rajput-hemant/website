import { standardLine } from "@/flavors/nephele/lib/hour";
import { cn } from "@/flavors/nephele/lib/utils";

/**
 * An instrument's note of when it was read: the station's hour from the
 * visitor's clock, the same as the plates'. The server sets the standard
 * morning in the same shape, so nothing moves when the clock arrives;
 * the hour binder fills it.
 */
export function HourNote({ className }: { className?: string }) {
  return (
    <span data-hour-note className={cn("figures", className)}>
      <span data-hour-screen className="print:hidden">
        {standardLine}
      </span>
      <span data-hour-paper className="hidden print:inline">
        {standardLine}
      </span>
    </span>
  );
}
