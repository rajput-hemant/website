import {
  VIEW_H,
  VIEW_W,
  type Anchor,
} from "@/flavors/drawing-set/components/projects/elevation-model";
import { cn, cssVars } from "@/flavors/drawing-set/lib/utils";

/** Approximate advance of the 5.5-unit mono face, for the label's backing box. */
const CHAR_W = 3.5;

/**
 * The redline layer on a generated elevation: the checker's pen marking each
 * band of the drawing with the stack item it stands for, by a leader line
 * from the band's own point. Drawn in the elevation's view box (and the same
 * 4% inset), inside the pan and zoom content, so it stays on the drawing.
 * Shown only while Redline is on; the A-301 schedule carries the same facts
 * for screen readers, so it is decorative.
 */
export function RedlineLayer({
  anchors,
  labels,
  className,
}: {
  anchors: Anchor[];
  /** One per anchor, in band order (the stack). */
  labels: string[];
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      data-redline-layer
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      className={cn(
        "redline-layer pointer-events-none absolute inset-0 size-full p-[4%]",
        className
      )}
    >
      {anchors.map((anchor, i) => {
        const label = labels[i];
        if (!label) return null;
        const text = label.toUpperCase();
        const elbowX = anchor.x - 10;
        const elbowY = anchor.y - 5;
        const width = text.length * CHAR_W + 6;
        return (
          <g key={anchor.mark} style={cssVars({ "--i": String(i) })}>
            <circle cx={anchor.x} cy={anchor.y} r={2.6} />
            <path
              d={`M${anchor.x - 2} ${anchor.y - 1.5}L${elbowX} ${elbowY}H${elbowX - 6}`}
            />
            <rect
              x={elbowX - 6 - width}
              y={elbowY - 4.5}
              width={width}
              height={9}
              className="redline-label-box"
            />
            <text x={elbowX - 9} y={elbowY + 2} textAnchor="end">
              {text}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
