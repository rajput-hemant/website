import { cssVars } from "@/flavors/calibre/lib/css-vars";
import { cn } from "@/flavors/calibre/lib/utils";

import { pad2 } from "@/lib/pad2";

/** A small extruded-looking wheel: `teeth` teeth round radius `r`, with four crossings. */
function wheelPath(r: number, teeth: number) {
  const root = r * 0.86;
  let d = "";
  for (let i = 0; i < teeth; i++) {
    const at = (f: number, rr: number) => {
      const a = ((i + f) / teeth) * Math.PI * 2;
      return `${(Math.cos(a) * rr).toFixed(2)} ${(Math.sin(a) * rr).toFixed(2)}`;
    };
    d += `${i === 0 ? "M" : "L"}${at(0, root)}L${at(0.25, r)}L${at(0.55, r)}L${at(0.8, root)}`;
  }
  return `${d}Z`;
}

/**
 * The complications (the project's stack) as a going train: one wheel per
 * item, the first the largest, each smaller wheel meshing into the last.
 * Pointing at an item (or focusing into the list) turns its wheel one beat.
 * The names are the list; the wheels are drawn beside them, aria-hidden.
 */
export function GearTrain({
  stack,
  className,
}: {
  stack: readonly string[];
  className?: string;
}) {
  return (
    <ol className={cn("grid gap-1", className)}>
      {stack.map((item, i) => {
        const r = Math.max(9, 17 - i * 1.6);
        const teeth = Math.round(r * 1.4);
        return (
          <li
            key={item}
            className="gear-row flex min-h-11 items-center gap-4 border-b border-line"
          >
            <svg
              viewBox="-20 -20 40 40"
              aria-hidden
              focusable="false"
              className="size-10 shrink-0"
            >
              <g
                className="gear"
                style={cssVars({ "--tooth": `${360 / teeth}deg` })}
              >
                <path d={wheelPath(r, teeth)} className="fill-gold" />
                <circle r={r * 0.62} className="fill-ground" />
                {[0, 1, 2, 3].map((k) => (
                  <rect
                    key={k}
                    x={-r * 0.62}
                    y={-0.9}
                    width={r * 1.24}
                    height={1.8}
                    transform={`rotate(${k * 45})`}
                    className="fill-gold"
                  />
                ))}
                <circle r={2.4} className="fill-ruby" />
              </g>
            </svg>
            <span className="w-6 shrink-0 spec">{pad2(i + 1)}</span>
            <span className="text-lead">{item}</span>
          </li>
        );
      })}
    </ol>
  );
}
