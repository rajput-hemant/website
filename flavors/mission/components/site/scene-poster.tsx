import {
  drawGlobe,
  type PosterMission,
} from "@/flavors/mission/lib/scene/drawing";
import {
  poses,
  viewFor,
  type Board,
  type SceneRoute,
} from "@/flavors/mission/lib/scene/poses";
import { STATE_LINE } from "@/flavors/mission/lib/scene/satellites";

/**
 * The globe drawn flat, with the scene's own projection: the hidden-line
 * graticule, the limb, one orbit per phase (the active ones in signal red,
 * each with its craft) and the launch site. It is the poster until the
 * canvas is ready, and the whole scene without WebGL, with the 3D
 * preference off, or on low power.
 */
export function ScenePoster({
  route,
  board,
  missions = [],
  t = board.now,
}: {
  route: SceneRoute;
  board: Board;
  /** The mission time to draw, today by default (the mission clock passes its own). */
  t?: number;
  /** The missions, on the pages that fly them. */
  missions?: readonly PosterMission[] | undefined;
}) {
  const drawing = drawGlobe(board, poses[route], t, missions);
  const v = viewFor(board);
  return (
    <svg
      viewBox={`${-v} ${-v} ${v * 2} ${v * 2}`}
      aria-hidden
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
      className="globe block size-full"
    >
      <g vectorEffect="non-scaling-stroke" strokeWidth="1">
        <path
          className="gr"
          d={drawing.graticule}
          vectorEffect="non-scaling-stroke"
        />
        <circle className="lb" r="1" vectorEffect="non-scaling-stroke" />
        {drawing.orbits.map((orbit, i) => (
          <path
            key={i}
            className={orbit.lit ? "ob on" : "ob"}
            d={orbit.d}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
      {drawing.orbits.map((orbit, i) =>
        orbit.craft ? (
          <rect
            key={i}
            className="st"
            x={orbit.craft[0] - 0.035}
            y={orbit.craft[1] - 0.035}
            width="0.07"
            height="0.07"
            transform={`rotate(45 ${orbit.craft[0]} ${orbit.craft[1]})`}
          />
        ) : null
      )}
      {drawing.sats.map((sat, i) => (
        <rect
          key={i}
          className={
            sat.line === STATE_LINE.inflight
              ? "st"
              : sat.line === STATE_LINE.deorbited
                ? "sm faint"
                : "sm"
          }
          x={sat.at[0] - 0.024}
          y={sat.at[1] - 0.024}
          width="0.048"
          height="0.048"
          transform={`rotate(45 ${sat.at[0]} ${sat.at[1]})`}
        />
      ))}
      {drawing.site ? (
        <g className="st">
          <circle cx={drawing.site[0]} cy={drawing.site[1]} r="0.024" />
          <circle
            className="rg"
            cx={drawing.site[0]}
            cy={drawing.site[1]}
            r="0.065"
            fill="none"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      ) : null}
    </svg>
  );
}
