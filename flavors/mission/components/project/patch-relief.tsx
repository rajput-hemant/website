import { MissionPatch } from "@/flavors/mission/components/flight/patch";
import type { MissionState } from "@/flavors/mission/lib/flight";
import { cn } from "@/flavors/mission/lib/utils";

import { Tilt } from "./tilt";

/**
 * The mission patch as an embroidered relief: a felt backing, the stitched
 * rim and lettering raised off it, the orbits and the craft raised again,
 * and a sheen that follows the light. Pure CSS 3D over the same SVG patch,
 * so it costs no WebGL and reads the same without script; the pointer (or a
 * finger dragged across it) tilts it.
 */
export function PatchRelief({
  id,
  name,
  code,
  state,
  technologies,
  year,
  index,
  className,
}: {
  id: string;
  name: string;
  code: string;
  state: MissionState;
  technologies: number;
  year: number | null;
  index: number;
  className?: string;
}) {
  const props = { name, code, state, technologies, year, index };
  return (
    <Tilt className={cn("relief", className)}>
      <div className="relief-body">
        <div className="relief-felt" />
        <MissionPatch
          {...props}
          id={`${id}-r`}
          part="rim"
          className="relief-layer relief-rim"
        />
        <MissionPatch
          {...props}
          id={`${id}-o`}
          part="orbits"
          className="relief-layer relief-orbits"
        />
        <div className="relief-sheen" />
      </div>
    </Tilt>
  );
}
