import { LATHE, latheLines, latheTake } from "@/flavors/runout/lib/lathe";

import { LatheDesk } from "./lathe-desk";

/** The disc's centre in the drawing. */
const CX = 320;
const CY = 310;

const round = (n: number) => Math.round(n * 100) / 100;

/** Two narrow wedges through the centre, where the cut grooves catch the light. */
const SHEEN = [-38, 142]
  .map((deg) => {
    const at = (d: number) => {
      const a = ((deg + d) * Math.PI) / 180;
      return `${round(CX + Math.cos(a) * LATHE.disc)} ${round(CY + Math.sin(a) * LATHE.disc)}`;
    };
    return `M${CX} ${CY} L${at(-7)} A${LATHE.disc} ${LATHE.disc} 0 0 1 ${at(7)} Z`;
  })
  .join(" ");

/**
 * The cutting room: a lathe seen from above, a blank lacquer on its
 * platter and the cutting head parked on its carriage. The visitor cuts
 * the take: drag the carriage in over the disc (or use the "Cutting head"
 * range, or "Cut take 01" to let the lathe run it), and the uncut gloss
 * shrinks behind the stylus, so each band's grooves appear as the head
 * crosses it while the readout names the band. A groove once cut stays
 * cut; moving the head back out lifts it. The server draws the blank and
 * every take's grooves under it; the desk (`lathe-desk.tsx`) only writes
 * custom properties, so nothing runs at rest. On paper the take prints
 * cut. The drawing is decorative: the readout, the cutting log and the
 * take sheets below carry everything it shows.
 */
export function Lathe({
  experiments,
}: {
  experiments: readonly {
    title: string;
    tags: readonly string[];
    year: number;
  }[];
}) {
  const takes = experiments.map((experiment, i) => latheTake(experiment, i));
  if (takes.length === 0) return null;
  const blank = LATHE.outer + 3;
  return (
    <LatheDesk
      takes={takes.map((take) => ({
        take: take.take,
        title: take.title,
        end: take.end,
        bands: take.bands,
        lines: latheLines(take),
      }))}
    >
      <svg
        aria-hidden
        viewBox="0 0 1000 620"
        className="lathe-art"
        focusable="false"
      >
        <defs>
          <radialGradient id="lathe-gloss" cx="38%" cy="30%" r="80%">
            <stop offset="0" stopColor="#3a3a3a" />
            <stop offset="0.55" stopColor="#202020" />
            <stop offset="1" stopColor="#181818" />
          </radialGradient>
        </defs>
        <rect
          className="lathe-plinth"
          x="8"
          y="8"
          width="984"
          height="604"
          rx="30"
        />
        <line className="lathe-rail" x1="560" y1="296" x2="984" y2="296" />
        <line className="lathe-rail" x1="560" y1="324" x2="984" y2="324" />
        <circle cx={CX} cy={CY} r={LATHE.disc + 14} className="lathe-platter" />
        <circle cx={CX} cy={CY} r={LATHE.disc} className="lathe-lacquer" />
        {takes.map((take, i) => (
          <g
            key={take.take}
            className="lathe-take"
            data-take={i}
            data-current={i === 0 ? "" : undefined}
          >
            {take.grooves.map((r) => (
              <circle key={r} cx={CX} cy={CY} r={r} className="lathe-groove" />
            ))}
          </g>
        ))}
        {/* The light catching the cut grooves: two narrow streaks across the disc. */}
        <path d={SHEEN} className="lathe-sheen" />
        {/* The uncut lacquer: it shrinks to the cut's end as the head rides in. */}
        <circle
          cx={CX}
          cy={CY}
          r={blank}
          fill="url(#lathe-gloss)"
          className="lathe-blank"
        />
        {/* The groove the stylus is cutting now, at the edge of the gloss. */}
        <circle cx={CX} cy={CY} r={blank} className="lathe-blank lathe-edge" />
        {takes.map((take, i) => (
          <g
            key={take.take}
            className="lathe-take lathe-label"
            data-take={i}
            data-current={i === 0 ? "" : undefined}
          >
            <circle cx={CX} cy={CY} r={LATHE.label} className="lathe-paper" />
            <text x={CX} y={CY - 30} className="lathe-stamp">
              TEST PRESSING
            </text>
            <text x={CX} y={CY + 32} className="lathe-hand">
              {take.take}
            </text>
            <text x={CX} y={CY + 58} className="lathe-hand lathe-title">
              {take.title.length > 18
                ? `${take.title.slice(0, 17).trimEnd()}…`
                : take.title}
            </text>
          </g>
        ))}
        <circle cx={CX} cy={CY} r="5" className="lathe-spindle" />
        {/* The carriage, drawn with its stylus at the edge of the lacquer. */}
        <g className="lathe-carriage">
          <rect
            x={CX + LATHE.outer + 30}
            y="256"
            width="150"
            height="108"
            rx="12"
            className="lathe-body"
          />
          <rect
            x={CX + LATHE.outer + 6}
            y="298"
            width="40"
            height="24"
            rx="4"
            className="lathe-head"
          />
          <path
            d={`M${CX + LATHE.outer + 7} 304 L${CX + LATHE.outer} 310 L${CX + LATHE.outer + 7} 316 Z`}
            className="lathe-stylus"
          />
          <circle
            cx={CX + LATHE.outer + 122}
            cy="292"
            r="20"
            className="lathe-scope"
          />
          <circle
            cx={CX + LATHE.outer + 122}
            cy="292"
            r="9"
            className="lathe-scope"
          />
          <circle
            cx={CX + LATHE.outer + 160}
            cy="344"
            r="6"
            className="lathe-lamp"
          />
        </g>
      </svg>
    </LatheDesk>
  );
}
