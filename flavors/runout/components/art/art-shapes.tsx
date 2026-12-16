import type { Font, Shape } from "@/flavors/runout/lib/art";

/** The edition's faces, by the generator's font keys. */
export const FONT_FAMILY: Record<Font, string> = {
  sans: "var(--font-sans)",
  mono: "var(--font-mono)",
};

/** How many steps a vertical fade is drawn in; the canvas uses the same. */
export const FADE_STEPS = 32;

const mix = (a: string, b: string, t: number) => {
  const parse = (hex: string) =>
    [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const [ar = 0, ag = 0, ab = 0] = parse(a);
  const [br = 0, bg = 0, bb = 0] = parse(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t);
  return `rgb(${c(ar, br)} ${c(ag, bg)} ${c(ab, bb)})`;
};

/** The colour of step `i` of a fade, shared with the canvas renderer. */
export const fadeStep = (from: string, to: string, i: number) =>
  mix(from, to, i / (FADE_STEPS - 1));

/** Draws the generator's primitives as SVG. No ids, so a sleeve can repeat on a page. */
export function ArtShapes({ shapes }: { shapes: readonly Shape[] }) {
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
        const h = shape.h / FADE_STEPS;
        return (
          <g key={i}>
            {Array.from({ length: FADE_STEPS }, (_, s) => (
              <rect
                key={s}
                x={shape.x}
                y={shape.y + s * h}
                width={shape.w}
                // Overlap by a hair so no seam shows between steps.
                height={h + 0.6}
                fill={fadeStep(shape.from, shape.to, s)}
              />
            ))}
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
