import { Led } from "@/flavors/surface/components/ui/primitives";
import { cn } from "@/flavors/surface/lib/utils";

/**
 * What the console's marks mean: the status lamps, and, given the year span,
 * the fader (the year a project was built, on the scale beside each slot)
 * and the meter (one segment per tool in its stack).
 */
export function LampKey({
  span,
  meter,
  className,
}: {
  span?: { from: number; to: number };
  meter?: number;
  className?: string;
}) {
  return (
    <ul
      aria-label="Console key"
      className={cn("legend flex flex-wrap gap-x-[22px] gap-y-2.5", className)}
    >
      <li className="flex items-center gap-2">
        <Led on />
        Steady: active or maintained
      </li>
      <li className="flex items-center gap-2">
        <Led on pulse />
        Pulsing: in progress
      </li>
      <li className="flex items-center gap-2">
        <Led />
        Dark: archived
      </li>
      {span ? (
        <li className="flex items-center gap-2">
          <i aria-hidden className="key-fader" />
          Fader: year built, {span.from} at the foot to {span.to} at the top
        </li>
      ) : null}
      {meter ? (
        <li className="flex items-center gap-2">
          <i aria-hidden className="key-meter" />
          Meter: one segment per tool, up to {meter}
        </li>
      ) : null}
    </ul>
  );
}
