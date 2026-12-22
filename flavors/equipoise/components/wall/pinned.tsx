import * as React from "react";
import { cn, cssVars } from "@/flavors/equipoise/lib/utils";
import { pinning } from "@/flavors/equipoise/lib/wall";

/**
 * A sheet pinned to the studio wall: paper, a pin of paint at the top, a
 * small tilt from its id, and a shadow cast down and to the right by the
 * same light that throws the mobile's. Touched or focused within, it swings
 * on its pin and settles (styles.css `.eq-pinned`).
 */
export function Pinned({
  id,
  as: Tag = "div",
  className,
  children,
  ...rest
}: {
  id: string;
  as?: "div" | "section" | "article" | "li";
  className?: string;
  children: React.ReactNode;
} & Omit<React.HTMLAttributes<HTMLElement>, "id" | "className">) {
  const { tilt, shift, pin } = pinning(id);
  return (
    <Tag
      {...rest}
      data-pin={pin}
      style={cssVars({ "--tilt": `${tilt}deg`, "--shift": `${shift}rem` })}
      className={cn("eq-pinned", className)}
    >
      {children}
    </Tag>
  );
}

/** The pencil study on a card: a little mobile of `count` pieces. */
export function Study({
  points,
  className,
}: {
  points: readonly { x: number; drop: number; r: number }[];
  className?: string;
}) {
  if (points.length === 0) return null;
  const first = points[0]?.x ?? 50;
  const last = points.at(-1)?.x ?? 50;
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 100 40"
      className={cn("eq-study block h-auto w-full", className)}
    >
      <path d={`M50 0 V6 M${first} 7 Q50 4 ${last} 7`} />
      {points.map((p) => (
        <g key={p.x}>
          <path d={`M${p.x} 7 V${p.drop}`} />
          <circle cx={p.x} cy={p.drop + p.r} r={p.r} />
        </g>
      ))}
    </svg>
  );
}
