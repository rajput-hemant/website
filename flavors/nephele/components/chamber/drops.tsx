import type { Drop } from "@/flavors/nephele/lib/chamber";
import { cssVars } from "@/flavors/nephele/lib/utils";

/** Droplets condensed in the jar, each a circle that fades in by its delay. */
export function Drops({ drops }: { drops: readonly Drop[] }) {
  return drops.map((p, i) => (
    <circle
      key={i}
      cx={p.x}
      cy={p.y}
      r={p.r}
      className="nf-ch-drop"
      style={cssVars({ "--d": String(p.d) })}
    />
  ));
}
