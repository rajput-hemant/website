import { cn } from "@/flavors/drawing-set/lib/utils";

import type { Project } from "@/lib/data/types";

import {
  elevationOf,
  VIEW_H,
  VIEW_W,
  type Shape,
  type Stroke,
} from "./elevation-model";

const STROKES: Record<Stroke, string> = {
  strong: "stroke-line-strong",
  soft: "stroke-ink-faint",
  faint: "stroke-line",
  accent: "stroke-accent",
};

function Draw({ shape }: { shape: Shape }) {
  switch (shape.kind) {
    case "path":
      return (
        <path
          d={shape.d}
          className={STROKES[shape.stroke]}
          strokeDasharray={shape.dash ? "3 2" : undefined}
        />
      );
    case "rect":
      return (
        <rect
          x={shape.x}
          y={shape.y}
          width={shape.w}
          height={shape.h}
          rx={shape.r}
          className={cn(
            STROKES[shape.stroke],
            shape.fill && "fill-accent stroke-none"
          )}
        />
      );
    case "circle":
      return (
        <circle
          cx={shape.cx}
          cy={shape.cy}
          r={shape.r}
          className={cn(
            STROKES[shape.stroke],
            shape.fill && "fill-current text-ink-faint"
          )}
        />
      );
    case "text":
      return (
        <text
          x={shape.x}
          y={shape.y}
          textAnchor={shape.anchor ?? "start"}
          className="fill-ink-faint stroke-none font-mono text-[5.5px] tracking-[0.08em] uppercase"
        >
          {shape.text}
        </text>
      );
  }
}

/**
 * The project's generated elevation (see elevation-model.ts): server-rendered
 * SVG linework, no client code. Decorative; the figure's caption names it.
 */
export function Elevation({
  project,
  className,
}: {
  project: Pick<Project, "slug" | "stack" | "name" | "tagline">;
  className?: string;
}) {
  const { shapes, archetype } = elevationOf(project);
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      data-elevation={archetype}
      className={cn(
        "size-full fill-none [stroke-width:0.6] [stroke-linecap:square]",
        className
      )}
    >
      {shapes.map((shape, i) => (
        <Draw key={i} shape={shape} />
      ))}
    </svg>
  );
}

/** The caption word for a project's view A: its image's alt, or the generated elevation's name. */
export function elevationLabel(
  project: Pick<Project, "slug" | "stack" | "name" | "tagline">
) {
  return elevationOf(project).label;
}
