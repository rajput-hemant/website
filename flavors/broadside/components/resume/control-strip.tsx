/**
 * The printer's control strip under the imprint in the sheet's head, as a
 * press proof carries one: a registration target, the four process solids, and a
 * halftone ramp from a fine screen to a solid. At reading size it is a
 * hairline of colour; it only resolves under the linen tester, where the
 * target's hairlines, the solids' names and the halftone's dots read, so
 * the glass has something to show wherever it starts. Drawn, not text:
 * hidden from assistive tech, and left off on paper.
 */

/** The strip's own units: about a pixel each at its rest width. */
const W = 216;
const H = 12;

/** The process solids, in press order. */
const SOLIDS = [
  { name: "C", fill: "#00a0de" },
  { name: "M", fill: "#d4006c" },
  { name: "Y", fill: "#ffe400" },
  { name: "K", fill: "#151515" },
];

/** The halftone ramp: a screen of dots at 1.5 units, each column fuller. */
const PITCH = 1.5;
const COLS = 30;
const ROWS = 5;
const RAMP_X = 104;

function Ramp() {
  const dots: { x: number; y: number; r: number }[] = [];
  for (let c = 0; c < COLS; c++) {
    // Coverage from 5% to a solid, as area: r grows as its square root.
    const cover = 0.05 + (0.95 * c) / (COLS - 1);
    const r = Math.min(PITCH * 0.72, Math.sqrt(cover / Math.PI) * PITCH);
    for (let k = 0; k < ROWS; k++)
      dots.push({
        x: RAMP_X + c * PITCH + (k % 2 ? PITCH / 2 : 0),
        y: 2.2 + k * PITCH,
        r: Math.round(r * 100) / 100,
      });
  }
  return (
    <g fill="#151515">
      {dots.map((d) => (
        <circle key={`${d.x}-${d.y}`} cx={d.x} cy={d.y} r={d.r} />
      ))}
    </g>
  );
}

export function ControlStrip() {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox={`0 0 ${W} ${H}`}
      className="control-strip pointer-events-none block w-[13.5rem] max-w-full print:hidden"
    >
      {/* The registration target: a circle and its cross, in hairlines. */}
      <g fill="none" stroke="#151515" strokeWidth="0.3">
        <circle cx="6" cy="6" r="3.4" />
        <circle cx="6" cy="6" r="1.6" />
        <path d="M0.6 6H11.4M6 0.6V11.4" />
      </g>
      {/* The solids, each named in the strip's own small capitals. */}
      {SOLIDS.map((s, i) => (
        <g key={s.name}>
          <rect x={16 + i * 11} y="1.5" width="9" height="6" fill={s.fill} />
          <text
            x={20.5 + i * 11}
            y="11"
            textAnchor="middle"
            className="control-strip-name"
          >
            {s.name}
          </text>
        </g>
      ))}
      {/* Tints of the black at a quarter, a half and three quarters. */}
      {[0.25, 0.5, 0.75].map((t, i) => (
        <g key={t}>
          <rect
            x={62 + i * 13}
            y="1.5"
            width="11"
            height="6"
            fill="#151515"
            fillOpacity={t}
          />
          <text
            x={67.5 + i * 13}
            y="11"
            textAnchor="middle"
            className="control-strip-name"
          >
            {t * 100}
          </text>
        </g>
      ))}
      <Ramp />
      <text
        x={RAMP_X + (COLS * PITCH) / 2}
        y="11.4"
        textAnchor="middle"
        className="control-strip-name"
      >
        Screen 5 to 100
      </text>
      {/* A second target closes the strip, as the press sets two. */}
      <g fill="none" stroke="#151515" strokeWidth="0.3">
        <circle cx={W - 6} cy="6" r="3.4" />
        <circle cx={W - 6} cy="6" r="1.6" />
        <path d={`M${W - 11.4} 6H${W - 0.6}M${W - 6} 0.6V11.4`} />
      </g>
    </svg>
  );
}
