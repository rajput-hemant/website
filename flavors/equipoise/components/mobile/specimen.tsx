import type { MobileElement } from "@/flavors/equipoise/lib/mobile/elements";
import { specimenPath } from "@/flavors/equipoise/lib/mobile/elevation";
import { cn } from "@/flavors/equipoise/lib/utils";

/** One sheet on its own, cut and painted as it hangs in the mobile. */
export function Specimen({
  element,
  size = 40,
  className,
}: {
  element: MobileElement;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox={`0 0 ${size} ${size}`}
      className={cn("shrink-0", className)}
    >
      <path
        className={`paint-${element.paint}`}
        d={specimenPath(element.outline, size)}
      />
    </svg>
  );
}
