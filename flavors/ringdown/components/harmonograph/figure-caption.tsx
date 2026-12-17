import {
  dampingText,
  phaseText,
  ratioText,
  type Figure,
} from "@/flavors/ringdown/lib/harmonograph/figure";
import { cn } from "@/flavors/ringdown/lib/utils";

/**
 * The figure's three numbers as a catalogue gives them: the ratio of the
 * pen's pendulums, the phase between them and the damping per swing.
 */
export function FigureNumbers({
  figure,
  className,
}: {
  figure: Figure;
  className?: string;
}) {
  return (
    <span className={cn("rd-numbers", className)}>
      <span>
        <abbr title="Frequency ratio" className="no-underline">
          Ratio
        </abbr>{" "}
        {ratioText(figure)}
      </span>
      <span>
        <abbr title="Phase between the pendulums" className="no-underline">
          φ
        </abbr>{" "}
        {phaseText(figure)}
      </span>
      <span>
        <abbr title="Damping per swing" className="no-underline">
          δ
        </abbr>{" "}
        {dampingText(figure)}
      </span>
    </span>
  );
}
