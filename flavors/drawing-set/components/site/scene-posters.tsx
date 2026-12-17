import type * as React from "react";
import type { SceneRoute } from "@/flavors/drawing-set/lib/scene/poses";
import { cssVars } from "@/flavors/drawing-set/lib/utils";

import { poseDrawing, posterScale } from "./pose-projection";

type V3 = [number, number, number];
type Tone = "ink" | "accent" | "faint" | "dash";
type Box = { at: V3; size: V3; tone?: Tone };

const TONE: Record<Tone, string> = {
  ink: "stroke-ink-soft",
  accent: "stroke-accent",
  faint: "stroke-ink-faint",
  dash: "stroke-accent [stroke-dasharray:4_4]",
};

/* The mock's 3/4 view: yaw -0.62, pitch 0.32, orthographic. */
const CY = Math.cos(-0.62);
const SY = Math.sin(-0.62);
const CP = Math.cos(0.32);
const SP = Math.sin(0.32);

function view([x, y, z]: V3): V3 {
  const rx = x * CY + z * SY;
  const rz = -x * SY + z * CY;
  return [rx, y * CP - rz * SP, y * SP + rz * CP];
}

const FACES: { normal: V3; corners: V3[] }[] = [
  {
    normal: [1, 0, 0],
    corners: [
      [1, -1, -1],
      [1, 1, -1],
      [1, 1, 1],
      [1, -1, 1],
    ],
  },
  {
    normal: [-1, 0, 0],
    corners: [
      [-1, -1, -1],
      [-1, -1, 1],
      [-1, 1, 1],
      [-1, 1, -1],
    ],
  },
  {
    normal: [0, 1, 0],
    corners: [
      [-1, 1, -1],
      [-1, 1, 1],
      [1, 1, 1],
      [1, 1, -1],
    ],
  },
  {
    normal: [0, -1, 0],
    corners: [
      [-1, -1, -1],
      [1, -1, -1],
      [1, -1, 1],
      [-1, -1, 1],
    ],
  },
  {
    normal: [0, 0, 1],
    corners: [
      [-1, -1, 1],
      [1, -1, 1],
      [1, 1, 1],
      [-1, 1, 1],
    ],
  },
  {
    normal: [0, 0, -1],
    corners: [
      [-1, -1, -1],
      [-1, 1, -1],
      [1, 1, -1],
      [1, -1, -1],
    ],
  },
];

const VISIBLE = FACES.filter((face) => view(face.normal)[2] > 1e-6);

/**
 * Hidden-line linework from boxes: each box's visible faces, filled with the
 * ground so nearer boxes cover farther edges, drawn back to front.
 */
function Linework({ boxes }: { boxes: Box[] }) {
  const polys = [...boxes]
    .sort((a, b) => view(a.at)[2] - view(b.at)[2])
    .map((box) => ({
      tone: box.tone ?? "ink",
      faces: VISIBLE.map((face) =>
        face.corners.map((corner) => {
          const [x, y] = view([
            box.at[0] + (corner[0] * box.size[0]) / 2,
            box.at[1] + (corner[1] * box.size[1]) / 2,
            box.at[2] + (corner[2] * box.size[2]) / 2,
          ]);
          const point: [number, number] = [x * 100, -y * 100];
          return point;
        })
      ),
    }));
  const points = polys.flatMap((poly) => poly.faces.flat());
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [minX, minY] = [Math.min(...xs) - 10, Math.min(...ys) - 10];
  const width = Math.max(...xs) + 10 - minX;
  const height = Math.max(...ys) + 10 - minY;

  return (
    <Svg
      viewBox={`${minX.toFixed(0)} ${minY.toFixed(0)} ${width.toFixed(0)} ${height.toFixed(0)}`}
    >
      {polys.map((poly, i) => (
        <g key={i} className={TONE[poly.tone]}>
          {poly.faces.map((face, j) => (
            <polygon
              key={j}
              className="fill-ground"
              points={face
                .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
                .join(" ")}
            />
          ))}
        </g>
      ))}
    </Svg>
  );
}

function Svg({
  viewBox,
  children,
}: {
  viewBox: string;
  children: React.ReactNode;
}) {
  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      strokeLinejoin="round"
      className="size-full [&_*]:[vector-effect:non-scaling-stroke]"
    >
      {children}
    </svg>
  );
}

const POSE_TONE = {
  ink: "stroke-ink-soft",
  accent: "stroke-accent",
  faint: "stroke-ink-faint",
};

/**
 * The route's ensemble (drafting table and plan chest, the route's drawer
 * pulled) from the live pose, so the hand-off to the scene is the same
 * drawing inking in rather than a swap. The SVG is laid out in target-plane
 * units and sized with container units the way fitDistance frames the live
 * camera (`.pose-poster` in styles.css).
 */
function PosePoster({ route }: { route: SceneRoute }) {
  const { faces, minX, maxX, minY, maxY } = poseDrawing(route);
  const scale = posterScale(route);
  const f = (n: number) => n.toFixed(3);
  return (
    <div
      className="pose-poster"
      style={cssVars({
        "--kw": scale.wide,
        "--kn": scale.narrow,
        "--sw": String(scale.wideShift),
        "--sn": String(scale.narrowShift),
        "--x0": f(minX),
        "--y1": f(maxY),
        "--vw": f(maxX - minX),
        "--vh": f(maxY - minY),
      })}
    >
      <svg
        viewBox={`${f(minX)} ${f(-maxY)} ${f(maxX - minX)} ${f(maxY - minY)}`}
        fill="none"
        strokeLinejoin="round"
        className="[&_*]:[vector-effect:non-scaling-stroke]"
      >
        {faces.map((face, i) => (
          <polygon
            key={i}
            className={`fill-ground ${POSE_TONE[face.tone]}`}
            points={face.points
              .map(([x, y]) => `${x.toFixed(3)},${(-y).toFixed(3)}`)
              .join(" ")}
          />
        ))}
      </svg>
    </div>
  );
}

const POSTERS: Record<SceneRoute, () => React.ReactNode> = {
  home: () => <PosePoster route="home" />,
  projects: () => <PosePoster route="projects" />,
  project: () => <PosePoster route="project" />,
  work: () => <PosePoster route="work" />,
  about: () => <PosePoster route="about" />,
  now: () => <PosePoster route="now" />,
  ask: () => <PosePoster route="ask" />,
  rfi: () => <PosePoster route="rfi" />,
  lab: () => <PosePoster route="lab" />,
  resume: () => <PosePoster route="resume" />,
  notfound: () => <PosePoster route="notfound" />,
};

/** Project J1 at rest: the stack as closed slabs, one per stack item. */
export function StackPoster({ count }: { count: number }) {
  const n = Math.max(1, Math.min(12, count));
  const boxes: Box[] = Array.from({ length: n }, (_, i) => ({
    at: [0, (n - 1 - i) * 0.16, 0],
    size: [1.6, 0.1, 1],
  }));
  return <Linework boxes={boxes} />;
}

/** The route's static linework drawing: the M1 poster and the permanent no-WebGL fallback. */
export function ScenePoster({ route }: { route: SceneRoute }) {
  return POSTERS[route]();
}
