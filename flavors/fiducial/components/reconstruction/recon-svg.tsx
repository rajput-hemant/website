import {
  leaderPath,
  viewPoint,
} from "@/flavors/fiducial/lib/chamber/recon-view";
import type {
  MeasuredTrack,
  Reconstruction,
  ReconstructionView,
} from "@/flavors/fiducial/lib/chamber/reconstruction";
import { cn } from "@/flavors/fiducial/lib/utils";

const f1 = (n: number) => (Math.round(n * 10) / 10).toString();

/** Bubbles by how hard the particle ionises: slow ones leave dense chains. */
/**
 * Bubble spacing by momentum, for a 3.4 wide round-capped stroke: each
 * dash is a dot as wide as the stroke, and the gap is longer than the
 * stroke is wide, so the beads stand apart as the live scene draws them
 * (a slow, heavily ionising track packs them closest), never a solid line.
 */
const dashFor = (t: MeasuredTrack) => {
  if (t.momentum < 120) return "0.4 4";
  if (t.momentum < 400) return "0.2 4.4";
  return "0.1 4.9";
};

/**
 * One camera's picture of the reconstructed event, as the measuring table
 * projects it: the lit liquid, the beam coming in, the vertex, every
 * measured track as a chain of bubbles with its number at its end, and the
 * delta rays. A chosen track (`data-on` on its group) re-forms its bubbles
 * along its length. `live` marks the paths the page redraws when the reader
 * slides the camera. Aria-hidden: the readouts carry every figure.
 */
export function ReconSvg({
  recon,
  view,
  id,
  cx,
  live = false,
  readoutOf,
  className,
}: {
  recon: Reconstruction;
  /** The readout each track label (and "beam") is read in. */
  readoutOf: Readonly<Record<string, string>>;
  view: ReconstructionView;
  /** Unique per page: the gradient and mask ids. */
  id: string;
  /** Where this camera sits along the base. */
  cx: number;
  live?: boolean;
  className?: string;
}) {
  const { width, height, fit } = recon;
  const vertex = viewPoint(fit, cx, 0, 0, 0);
  const decay = recon.decay
    ? viewPoint(fit, cx, recon.decay[0], recon.decay[1], recon.decay[2])
    : null;
  const path = (key: string) => (live ? key : undefined);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden
      focusable="false"
      className={cn("fd-recon-svg", className)}
    >
      <defs>
        <radialGradient id={`${id}-glow`} cx="46%" cy="44%" r="70%">
          <stop offset="0" className="fd-stop-lit" />
          <stop offset="0.72" className="fd-stop-liquid" />
          <stop offset="1" className="fd-stop-edge" />
        </radialGradient>
        {recon.tracks.map((t, i) => (
          <mask
            key={t.id}
            id={`${id}-m-${t.id}`}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={width}
            height={height}
          >
            <path
              d={view.tracks[i]?.d}
              pathLength={1}
              className="fd-reveal"
              data-path={path(t.id)}
            />
          </mask>
        ))}
      </defs>
      <rect
        width={width}
        height={height}
        rx="40"
        fill={`url(#${id}-glow)`}
        className="fd-recon-liquid"
      />
      <g className="fd-recon-scale">
        {[
          [60, 60],
          [width - 60, 60],
          [60, height - 60],
          [width - 60, height - 60],
        ].map(([x = 0, y = 0]) => (
          <path
            key={`${x}-${y}`}
            d={`M${x - 9} ${y}H${x + 9}M${x} ${y - 9}V${y + 9}`}
          />
        ))}
      </g>
      <g data-track={readoutOf.beam} className="fd-recon-track">
        <path
          d={view.beam}
          className="fd-recon-beam"
          data-path={path("beam")}
        />
        <path
          d={view.beam}
          className="fd-recon-hit"
          data-pick={readoutOf.beam}
          data-path={path("beam")}
        />
      </g>
      {view.marks.map((d, i) => (
        <path
          key={i}
          d={d}
          className="fd-recon-delta"
          data-path={path(`mark-${i}`)}
        />
      ))}
      {recon.tracks.map((t, i) => {
        const drawn = view.tracks[i];
        if (!drawn) return null;
        return (
          <g
            key={t.id}
            data-track={readoutOf[t.label]}
            data-charge={t.charge > 0 ? "+" : "-"}
            className="fd-recon-track"
          >
            <path
              d={drawn.d}
              strokeDasharray={dashFor(t)}
              className="fd-recon-bubbles"
              data-path={path(t.id)}
            />
            <path
              d={drawn.d}
              mask={`url(#${id}-m-${t.id})`}
              className="fd-recon-formed"
              data-path={path(t.id)}
            />
            <path
              d={drawn.d}
              className="fd-recon-hit"
              data-pick={readoutOf[t.label]}
              data-path={path(t.id)}
            />
            <path
              d={leaderPath(drawn.end, drawn.tip)}
              className="fd-recon-leader"
              data-leader={live ? t.id : undefined}
            />
            <text
              x={f1(drawn.tip[0])}
              y={f1(drawn.tip[1])}
              className="fd-recon-label"
              data-tip={live ? t.id : undefined}
            >
              {t.label}
            </text>
          </g>
        );
      })}
      {decay ? (
        <circle
          cx={f1(decay[0])}
          cy={f1(decay[1])}
          r="3.2"
          className="fd-recon-decay"
        />
      ) : null}
      <circle
        cx={f1(vertex[0])}
        cy={f1(vertex[1])}
        r="4.5"
        className="fd-recon-vertex"
      />
    </svg>
  );
}
