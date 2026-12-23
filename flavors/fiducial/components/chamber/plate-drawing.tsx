import type {
  Drawing,
  DrawnTrack,
} from "@/flavors/fiducial/lib/chamber/drawing";
import { cn } from "@/flavors/fiducial/lib/utils";

/**
 * Bubble spacing and size by how hard the particle ionises the liquid. The
 * caps are round, so each short dash is a bead as wide as the stroke and
 * the gap left open is the gap less the width: separate beads, as the live
 * shader draws them, not a solid line.
 */
function bubbles(t: DrawnTrack): { width: number; dash: string } {
  if (t.kind === "fiducial") return { width: 1.1, dash: "none" };
  if (t.kind === "beam") return { width: 0.9, dash: "0.15 1.9" };
  if (t.ion > 0.12) return { width: 1.45, dash: "0.5 1.4" };
  if (t.ion > 0.05) return { width: 1.1, dash: "0.2 1.7" };
  return { width: 1, dash: "0.15 1.9" };
}

const depthOpacity = (depth: number) =>
  (0.5 + 0.5 * Math.min(1, Math.max(0, (depth + 1) / 2))).toFixed(2);

/**
 * The plate as a drawing, from the same model and stepping as the live
 * scene: the chamber body, the lit window, every track as a chain of
 * bubbles (paler the deeper it lies), and the fiducial crosses on both
 * glasses. It is the poster, the reduced-motion and no-WebGL plate, and
 * the print.
 */
export function PlateDrawing({
  drawing,
  id,
  focus = -1,
  className,
}: {
  drawing: Drawing;
  /** Unique per page: the gradient and clip ids. */
  id: string;
  /** The event this page is about: its tracks are drawn full strength. */
  focus?: number;
  className?: string;
}) {
  const { width, height, glow } = drawing;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid slice"
      data-plate-drawing={width > height ? "wide" : "tall"}
      className={cn("block size-full", className)}
      aria-hidden
      focusable="false"
    >
      <defs>
        <radialGradient
          id={`${id}-glow`}
          gradientUnits="userSpaceOnUse"
          cx={glow.cx}
          cy={glow.cy}
          r={Math.max(glow.rx, glow.ry)}
          gradientTransform={`translate(${glow.cx} ${glow.cy}) scale(1 ${(glow.ry / Math.max(glow.rx, glow.ry)).toFixed(3)}) translate(${-glow.cx} ${-glow.cy})`}
        >
          <stop offset="0" className="fd-stop-lit" />
          <stop offset="0.7" className="fd-stop-liquid" />
          <stop offset="1" className="fd-stop-edge" />
        </radialGradient>
        <clipPath id={`${id}-window`}>
          <path d={drawing.window} />
        </clipPath>
      </defs>
      <rect width={width} height={height} className="fd-film" />
      <path d={drawing.window} fill={`url(#${id}-glow)`} />
      <g clipPath={`url(#${id}-window)`} className="fd-tracks">
        {drawing.tracks.map((t, i) => {
          const b = bubbles(t);
          return (
            <path
              key={i}
              d={t.d}
              strokeWidth={b.width}
              strokeDasharray={b.dash}
              strokeOpacity={
                t.kind === "fiducial"
                  ? t.depth < 0
                    ? "0.4"
                    : "0.85"
                  : depthOpacity(t.depth)
              }
              data-row={t.row}
              data-event={t.event >= 0 ? t.event : undefined}
              data-focus={focus >= 0 && t.event === focus ? "" : undefined}
            />
          );
        })}
      </g>
      <path d={drawing.window} className="fd-rim" />
    </svg>
  );
}
