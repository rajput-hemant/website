import {
  bridgeOpen,
  LAYOUT,
  parseBoard,
  POSTER_SCALE,
  posterView,
  settings,
} from "@/flavors/calibre/lib/scene/poses";
import { BRIDGE_BARS } from "@/flavors/calibre/lib/scene/reveal";

/** Plate units to the poster's 200 unit square, +y up on the plate. */
const S = POSTER_SCALE;
const px = (x: number) => 100 + x * S;
const py = (y: number) => 100 - y * S;

function Wheel({
  x,
  y,
  r,
  teeth,
}: {
  x: number;
  y: number;
  r: number;
  teeth: number;
}) {
  const R = r * S;
  const pitch = (2 * Math.PI * R) / teeth;
  return (
    <g>
      {/* The brass: a filled wheel, lit from the upper left as the scene's is. */}
      <circle
        cx={px(x)}
        cy={py(y)}
        r={R - 1}
        className="fill-scene-wheel"
        fillOpacity={0.72}
      />
      <circle cx={px(x)} cy={py(y)} r={R - 1} fill="url(#brass)" />
      <circle
        cx={px(x)}
        cy={py(y)}
        r={R}
        fill="none"
        className="stroke-scene-wheel"
        strokeWidth={2.4}
        strokeDasharray={`${pitch / 2} ${pitch / 2}`}
      />
      <circle
        cx={px(x)}
        cy={py(y)}
        r={R - 1.6}
        fill="none"
        className="stroke-scene-wheel"
        strokeWidth={1.4}
      />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <line
            key={i}
            x1={px(x)}
            y1={py(y)}
            x2={px(x) + Math.cos(a) * (R - 2)}
            y2={py(y) + Math.sin(a) * (R - 2)}
            className="stroke-scene-wheel"
            strokeWidth={1.6}
          />
        );
      })}
    </g>
  );
}

/**
 * A bridge as the scene cuts it (`BRIDGE_BARS`): a bar with round ends from
 * one point to the other, `w` either side of its line, in poster units.
 */
function barPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
  w: number
) {
  const ax = px(from.x);
  const ay = py(from.y);
  const bx = px(to.x);
  const by = py(to.y);
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const r = w * S;
  const nx = (-(by - ay) / len) * r;
  const ny = ((bx - ax) / len) * r;
  const f = (n: number) => n.toFixed(1);
  return `M${f(ax + nx)} ${f(ay + ny)}L${f(bx + nx)} ${f(by + ny)}A${f(r)} ${f(r)} 0 0 0 ${f(bx - nx)} ${f(by - ny)}L${f(ax - nx)} ${f(ay - ny)}A${f(r)} ${f(r)} 0 0 0 ${f(ax + nx)} ${f(ay + ny)}Z`;
}

function Bridge({ d }: { d: string }) {
  return (
    <>
      <path
        d={d}
        className="fill-scene-bridge stroke-scene-case"
        strokeWidth={0.6}
      />
      <path d={d} fill="url(#geneva)" />
    </>
  );
}

/**
 * The movement drawn flat, seen through the caseback: the perlage plate,
 * the gold train, the bridges with their blued screws, the balance and its
 * hairspring, and every jewel (one per project) with this page's lit. It is
 * the poster until the canvas is ready, and the whole scene without WebGL,
 * with the scene off, or on low power.
 */
export function ScenePoster({
  board,
  route = "home",
}: {
  board: string | null;
  route?: string;
}) {
  const { jewels, lit, open } = parseBoard(board);
  // A bridge lifted off in the scene (a project page's open section) is
  // out of the window there, so the poster leaves it out too.
  const bars = BRIDGE_BARS.filter((_, i) => !bridgeOpen(open, i));
  const { centre, third, fourth, escape, balance, barrel } = LAYOUT;
  // Seen as the scene's camera first sees it on this route: turned and
  // tilted by the same pose, through the same window.
  const view = posterView(route, board);
  return (
    <svg
      viewBox={view.viewBox}
      aria-hidden
      focusable="false"
      className="block h-full w-full"
    >
      <defs>
        <pattern
          id="perlage"
          width="9"
          height="9"
          patternUnits="userSpaceOnUse"
        >
          <circle
            cx="4.5"
            cy="4.5"
            r="3.6"
            fill="#fff"
            fillOpacity="0.32"
            className="stroke-scene-case"
            strokeWidth="0.5"
            strokeOpacity="0.45"
          />
        </pattern>
        {/* The brass sheen over a wheel's fill. */}
        <radialGradient id="brass" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#000" stopOpacity="0.12" />
        </radialGradient>
        <pattern
          id="geneva"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-24)"
        >
          <rect width="6" height="3" fill="#fff" fillOpacity="0.28" />
        </pattern>
      </defs>
      {/* The plate under the window's corners, wherever the turn leaves them. */}
      <rect
        x="-60"
        y="-60"
        width="320"
        height="320"
        className="fill-scene-plate"
      />
      <g transform={`matrix(${view.matrix.join(" ")})`}>
        <rect x="-60" y="-60" width="320" height="320" fill="url(#perlage)" />
        <Wheel x={barrel.x} y={barrel.y} r={barrel.r} teeth={64} />
        <Wheel x={centre.x} y={centre.y} r={centre.r} teeth={60} />
        <Wheel x={third.x} y={third.y} r={third.r} teeth={48} />
        <Wheel x={fourth.x} y={fourth.y} r={fourth.r} teeth={44} />
        <Wheel x={escape.x} y={escape.y} r={escape.r} teeth={15} />
        {bars.map(([from, to, w]) => (
          <Bridge key={`${from.x}${from.y}`} d={barPath(from, to, w)} />
        ))}
        <circle
          cx={px(balance.x)}
          cy={py(balance.y)}
          r={balance.r * S}
          fill="none"
          className="stroke-scene-wheel"
          strokeWidth={3}
        />
        <path
          d={Array.from({ length: 120 }, (_, i) => {
            const t = i / 119;
            const a = t * Math.PI * 2 * 7;
            const r = (0.04 + t * 0.2) * S;
            return `${i ? "L" : "M"}${(px(balance.x) + Math.cos(a) * r).toFixed(1)} ${(py(balance.y) + Math.sin(a) * r).toFixed(1)}`;
          }).join("")}
          fill="none"
          className="stroke-scene-screw"
          strokeWidth={0.6}
          strokeOpacity={0.8}
        />
        {bars.flatMap(([from, to]) =>
          [from, to].map((at) => (
            <circle
              key={`${at.x}${at.y}`}
              cx={px(at.x)}
              cy={py(at.y)}
              r={0.035 * S}
              className="fill-scene-screw"
            />
          ))
        )}
        {settings(jewels).map((seat) => (
          <g key={seat.n}>
            <circle
              cx={px(seat.x)}
              cy={py(seat.y)}
              r={seat.on === "chaton" ? 4.4 : 2.6}
              className="fill-scene-wheel"
            />
            <circle
              cx={px(seat.x)}
              cy={py(seat.y)}
              r={seat.n === lit ? 3.4 : 2.1}
              className="fill-scene-ruby"
              stroke={seat.n === lit ? "#fff" : "none"}
              strokeWidth={0.8}
            />
          </g>
        ))}
        <circle
          cx="100"
          cy="100"
          r="100"
          fill="none"
          className="stroke-scene-case"
          strokeWidth="4"
        />
      </g>
    </svg>
  );
}
