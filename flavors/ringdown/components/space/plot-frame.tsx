import {
  DAMP_TICKS,
  dampToV,
  RATIO_TICKS,
  ratioToU,
} from "@/flavors/ringdown/lib/harmonograph/space";

/** The plot's box in its own units; the points sit inside the frame. */
export const W = 1000;
export const H = 640;
export const PAD = { left: 92, right: 28, top: 26, bottom: 74 };
export const X = (u: number) => PAD.left + u * (W - PAD.left - PAD.right);
export const Y = (v: number) => H - PAD.bottom - v * (H - PAD.top - PAD.bottom);

/** Ratios whose figures crowd their neighbours': unlabelled on a phone. */
const MINOR = new Set(["4:3", "5:3"]);

/**
 * The plot's engraving, without the points or the dials' setting: its
 * frame, the dotted graticule at the marked ratios and dampings, the
 * figures on both axes and the axes' names. SVG children, in plot units.
 */
export function PlotGrid() {
  return (
    <>
      <rect
        x={PAD.left}
        y={PAD.top}
        width={W - PAD.left - PAD.right}
        height={H - PAD.top - PAD.bottom}
        className="rd-plot-frame"
      />
      {RATIO_TICKS.map(([a, b]) => {
        const x = X(ratioToU(a / b));
        return (
          <g key={`${a}:${b}`}>
            <line
              x1={x}
              x2={x}
              y1={PAD.top}
              y2={H - PAD.bottom}
              className="rd-plot-grid"
            />
            <line
              x1={x}
              x2={x}
              y1={H - PAD.bottom}
              y2={H - PAD.bottom + 8}
              className="rd-plot-tick"
            />
            <text
              x={x}
              y={H - PAD.bottom + 30}
              textAnchor="middle"
              className={
                MINOR.has(`${a}:${b}`)
                  ? "rd-plot-num rd-plot-minor"
                  : "rd-plot-num"
              }
            >
              {a} : {b}
            </text>
          </g>
        );
      })}
      {DAMP_TICKS.map((d) => {
        const y = Y(dampToV(d));
        return (
          <g key={d}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y}
              y2={y}
              className="rd-plot-grid"
            />
            <line
              x1={PAD.left - 8}
              x2={PAD.left}
              y1={y}
              y2={y}
              className="rd-plot-tick"
            />
            <text
              x={PAD.left - 14}
              y={y + 5}
              textAnchor="end"
              className="rd-plot-num"
            >
              {d}
            </text>
          </g>
        );
      })}
      <text
        x={(PAD.left + W - PAD.right) / 2}
        y={H - 12}
        textAnchor="middle"
        className="rd-plot-axis"
      >
        Frequency ratio of the pen&apos;s pendulums, across : along
      </text>
      <text
        transform={`translate(22 ${(PAD.top + H - PAD.bottom) / 2}) rotate(-90)`}
        textAnchor="middle"
        className="rd-plot-axis rd-plot-axis-y"
      >
        Damping per swing
      </text>
    </>
  );
}
