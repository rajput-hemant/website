import type { Plate } from "@/flavors/ebru/lib/collection";
import { cn } from "@/flavors/ebru/lib/utils";

import { TippedSheet } from "../book/plates";
import { LazyLiftHand } from "./lazy-lift-hand";

/**
 * The pull as an object: the marbler's tray at an angle, the sheet lifted
 * off the size toward the reader (`LiftHand`, loaded late). Until then, and
 * with motion off, without WebGL and on paper, the same figure is still:
 * the tray drawn in CSS and the sheet tipped in it as the book keeps it.
 * The box keeps its shape throughout, so nothing shifts.
 */
export function SheetLift({
  plate,
  id,
  className,
}: {
  plate: Plate;
  id: string;
  className?: string;
}) {
  return (
    <div id={id} className={cn("eb-lift", className)}>
      <span aria-hidden className="eb-lift-tray" />
      <TippedSheet plate={plate} className="eb-lift-poster" />
      <LazyLiftHand figure={id} />
    </div>
  );
}
