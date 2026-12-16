import * as React from "react";
import type { Font, Shape } from "@/flavors/runout/lib/art";

/** The edition's faces, by the generator's font keys. */
export const FONT_FAMILY: Record<Font, string> = {
  sans: "var(--font-sans)",
  mono: "var(--font-mono)",
};

/**
 * Draws the generator's primitives as SVG. A fade is a real gradient (a
 * stack of bands seams at fractional pixels), under an id from `useId`,
 * so a sleeve can repeat on a page.
 */
export function ArtShapes({ shapes }: { shapes: readonly Shape[] }) {
  const id = React.useId();
  return shapes.map((shape, i) => {
    switch (shape.kind) {
      case "rect":
        return (
          <rect
            key={i}
            x={shape.x}
            y={shape.y}
            width={shape.w}
            height={shape.h}
            fill={shape.fill}
            opacity={shape.opacity}
          />
        );
      case "fade": {
        const fill = `${id}f${i}`;
        return (
          <g key={i}>
            <defs>
              <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={shape.from} />
                <stop offset="1" stopColor={shape.to} />
              </linearGradient>
            </defs>
            <rect
              x={shape.x}
              y={shape.y}
              width={shape.w}
              height={shape.h}
              fill={`url(#${fill})`}
            />
          </g>
        );
      }
      case "line":
        return (
          <line
            key={i}
            x1={shape.x1}
            y1={shape.y1}
            x2={shape.x2}
            y2={shape.y2}
            stroke={shape.stroke}
            strokeWidth={shape.width}
            opacity={shape.opacity}
          />
        );
      case "circle":
        return (
          <circle
            key={i}
            cx={shape.cx}
            cy={shape.cy}
            r={shape.r}
            fill={shape.fill ?? "none"}
            stroke={shape.stroke}
            strokeWidth={shape.width}
            opacity={shape.opacity}
          />
        );
      case "text":
        return (
          <text
            key={i}
            x={shape.x}
            y={shape.y}
            fill={shape.fill}
            fontSize={shape.size}
            fontWeight={shape.weight}
            textAnchor={shape.anchor}
            letterSpacing={shape.tracking * shape.size}
            opacity={shape.opacity}
            style={{ fontFamily: FONT_FAMILY[shape.font] }}
          >
            {shape.text}
          </text>
        );
      case "arc":
        return (
          <g
            key={i}
            fill={shape.fill}
            opacity={shape.opacity}
            fontSize={shape.size}
            textAnchor="middle"
            style={{ fontFamily: FONT_FAMILY[shape.font] }}
          >
            {shape.glyphs.map((glyph, g) => (
              <text
                key={g}
                x={shape.cx}
                y={shape.cy - shape.r}
                transform={`rotate(${((glyph.angle * 180) / Math.PI).toFixed(3)} ${shape.cx} ${shape.cy})`}
              >
                {glyph.char}
              </text>
            ))}
          </g>
        );
    }
  });
}
