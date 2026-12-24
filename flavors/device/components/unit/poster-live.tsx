"use client";

import { COLS, renderDisplay } from "@/flavors/device/lib/display";
import { levelsFor } from "@/flavors/device/lib/product";
import { dialIndex, drawFaders } from "@/flavors/device/lib/scene/drawing";
import type { Pose } from "@/flavors/device/lib/scene/poses";

import { useUnit } from "./unit-provider";

const points = (pts: readonly { x: number; y: number }[]) =>
  pts.map((p) => `${p.x},${p.y}`).join(" ");

/** The lit dots at one level, as one path in grid units. */
function dotPath(dots: Uint8Array, level: number) {
  let d = "";
  for (let i = 0; i < dots.length; i++) {
    if (dots[i] !== level) continue;
    d += `M${(i % COLS) + 0.15} ${Math.floor(i / COLS) + 0.15}h.7v.7h-.7z`;
  }
  return d;
}

/** The poster's parts that follow the selected program. */
export function PosterLive({
  part,
  pose,
}: {
  part: "display" | "dial" | "faders";
  pose: Pose;
}) {
  const selected = useUnit((s) => s.selected);
  const programs = useUnit((s) => s.programs);
  const program = programs[selected];
  const armed = useUnit((s) => s.armed);

  if (part === "display") {
    const dots = renderDisplay({
      index: pose.signal && program ? selected : null,
      count: programs.length,
      name: program?.name ?? "",
    });
    return (
      <>
        <path
          d={dotPath(dots, 2)}
          className={armed ? "dot-signal" : "dot-on"}
        />
        <path d={dotPath(dots, 3)} className="dot-signal" />
      </>
    );
  }
  if (part === "dial") {
    const [a, b] = dialIndex(pose, selected, programs.length);
    return (
      <line
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        className="stroke-signal"
        strokeWidth={5}
        strokeLinecap="round"
      />
    );
  }
  // `data-poster-faders`: the product page's "Run the motors" slides these.
  return (
    <g data-poster-faders>
      {drawFaders(pose, levelsFor(program, programs)).map((shape) => (
        <g key={shape.id}>
          <polygon points={points(shape.hull)} className="f-fader" />
          <polygon points={points(shape.top)} className="f-fader edge" />
        </g>
      ))}
    </g>
  );
}
