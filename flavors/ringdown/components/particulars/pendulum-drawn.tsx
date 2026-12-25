import * as React from "react";
import {
  blockDrawing,
  bobBands,
  bobShadow,
  bracketDrawing,
} from "@/flavors/ringdown/lib/harmonograph/pendulum-drawing";

/*
 * The poster's pendulum, drawn from the live scene's own form and view
 * (lib/harmonograph/pendulum-drawing.ts): the same cock, screws, pin,
 * block, turned bob and nut, at the same slant, with the same hatched
 * shadow on the card, so the hand-over to the live engraving changes its
 * texture and nothing else. Each part is an SVG one rem square whose
 * origin is the part's own point (the pivot, or the bob's centre), drawn
 * in rem past its box.
 */

const BRACKET = bracketDrawing();
const BLOCK = blockDrawing();
const BANDS = bobBands();
const SHADOW = bobShadow();

function Rem({
  className,
  children,
}: {
  className: string;
  children: React.ReactNode;
}) {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="-0.5 -0.5 1 1"
      className={className}
    >
      {children}
    </svg>
  );
}

/** The engraver's crossed hatch for a shadow on the card, in rem. */
function Hatch({ id }: { id: string }) {
  return (
    <defs>
      <pattern
        id={id}
        width="0.32"
        height="0.32"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(-52)"
      >
        <line
          x1="0"
          y1="0.16"
          x2="0.32"
          y2="0.16"
          className="rd-drawn-line-a"
        />
        <line
          x1="0.16"
          y1="0"
          x2="0.16"
          y2="0.32"
          className="rd-drawn-line-b"
        />
      </pattern>
    </defs>
  );
}

/** The still parts, at the pivot: the cock and its shadow, two screws and the pin. */
export function DrawnBracket() {
  return (
    <Rem className="rd-drawn rd-drawn-bracket">
      <Hatch id="rd-hatch-cock" />
      <g fill="url(#rd-hatch-cock)">
        {BRACKET.shadow.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <path d={BRACKET.top} className="rd-drawn-brass rd-drawn-lit" />
      <path d={BRACKET.front} className="rd-drawn-brass" />
      <path d={BRACKET.side} className="rd-drawn-brass rd-drawn-dark" />
      {BRACKET.screws.map((s) => (
        <ellipse
          key={s.x}
          cx={s.x}
          cy={s.y}
          rx={s.rx}
          ry={s.ry}
          className="rd-drawn-steel"
        />
      ))}
      <path d={BRACKET.pin.body} className="rd-drawn-steel" />
      <ellipse
        cx={BRACKET.pin.x}
        cy={BRACKET.pin.y}
        rx={BRACKET.pin.rx}
        ry={BRACKET.pin.ry}
        className="rd-drawn-steel"
      />
    </Rem>
  );
}

/** The suspension block, at the pivot, swinging with the rod. */
export function DrawnBlock() {
  return (
    <Rem className="rd-drawn rd-drawn-block">
      <path d={BLOCK.top} className="rd-drawn-steel rd-drawn-lit" />
      <path d={BLOCK.front} className="rd-drawn-steel" />
      <path d={BLOCK.side} className="rd-drawn-steel rd-drawn-dark" />
    </Rem>
  );
}

/** The bob's shadow on the card, from the bob's centre. */
export function DrawnBobShadow() {
  return (
    <Rem className="rd-drawn rd-drawn-shade">
      <Hatch id="rd-hatch-bob" />
      <path
        d={SHADOW.path}
        transform={`translate(${SHADOW.dx} ${SHADOW.dy})`}
        fill="url(#rd-hatch-bob)"
      />
    </Rem>
  );
}

/** The turned bob and its nut, from the bob's centre. */
export function DrawnBob() {
  return (
    <Rem className="rd-drawn rd-drawn-bob">
      {BANDS.map((b, i) => (
        <g key={i} className={b.steel ? "rd-drawn-steel" : "rd-drawn-brass"}>
          <path d={b.outline} className="rd-drawn-turn" />
          <path d={b.lines} className="rd-drawn-cut" />
          {b.top ? <path d={b.top} className="rd-drawn-lit" /> : null}
        </g>
      ))}
    </Rem>
  );
}
