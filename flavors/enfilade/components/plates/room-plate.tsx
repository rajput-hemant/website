import * as React from "react";
import { sideOf, type Material } from "@/flavors/enfilade/lib/gallery";
import { silhouette, workHeight } from "@/flavors/enfilade/lib/scene/forms";
import {
  bayCentre,
  HALL,
  plinthAt,
  vantage,
  type PlanWork,
  type Station,
  type Vec3,
} from "@/flavors/enfilade/lib/scene/hall";
import {
  projector,
  type Projector,
} from "@/flavors/enfilade/lib/scene/project";

const W = HALL.width / 2;

const materialClass: Record<Material, string> = {
  bronze: "fill-scene-bronze",
  plaster: "fill-scene-plaster",
  basalt: "fill-scene-basalt",
  frame: "fill-none stroke-scene-frame",
};

const strokeClass: Record<Material, string> = {
  bronze: "stroke-scene-bronze",
  plaster: "stroke-scene-plaster",
  basalt: "stroke-scene-basalt",
  frame: "stroke-scene-frame",
};

const quad = (
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  vertical: "x" | "z" | "y"
): Vec3[] =>
  vertical === "x"
    ? [
        [x0, y0, z0],
        [x0, y0, z1],
        [x0, y1, z1],
        [x0, y1, z0],
      ]
    : vertical === "z"
      ? [
          [x0, y0, z0],
          [x1, y0, z0],
          [x1, y1, z0],
          [x0, y1, z0],
        ]
      : [
          [x0, y0, z0],
          [x1, y0, z0],
          [x1, y0, z1],
          [x0, y0, z1],
        ];

function ring(cx: number, y: number, cz: number, r: number): Vec3[] {
  return Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * Math.PI * 2;
    const point: Vec3 = [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];
    return point;
  });
}

function Poly({
  p,
  points,
  className,
  fill,
  opacity,
}: {
  p: Projector;
  points: readonly Vec3[];
  className?: string;
  fill?: string;
  opacity?: number;
}) {
  const d = p.polygon(points);
  if (!d) return null;
  return (
    <polygon points={d} className={className} fill={fill} opacity={opacity} />
  );
}

/** One work in its bay: the beam, the pool, the plinth and the piece, then its label on the wall. */
function Work({
  p,
  n,
  work,
  lit,
  ids,
  camera,
  beam,
}: {
  p: Projector;
  n: number;
  work: PlanWork;
  lit: boolean;
  ids: { beam: string; pool: string; shadow: string };
  camera: Vec3;
  /** Off in the plan, where a beam seen from above is only a wedge. */
  beam: boolean;
}) {
  const side = sideOf(n);
  const { x, z } = plinthAt(n, side);
  const half = HALL.plinth.width / 2;
  const ph = HALL.plinth.height;
  const top: Vec3 = [x, ph, z];
  const anchor = p.toPlate(p.toCamera(top));
  const k = p.scaleAt(top);
  const h = workHeight(work.height);
  // The piece stands up from the plinth top; skip it when none of it lands.
  const onPlate =
    anchor !== null &&
    k > 0 &&
    anchor[0] > -k &&
    anchor[0] < p.width + k &&
    anchor[1] > 0 &&
    anchor[1] - h * k < p.height;
  const faces: { points: Vec3[]; className: string }[] = [];
  // The face toward the eye: the front from the entrance side, the back
  // when looking up the hall from the exit.
  if (camera[2] > z + half || camera[2] < z - half) {
    const fz = camera[2] > z ? z + half : z - half;
    faces.push({
      points: quad(x - half, 0, fz, x + half, ph, fz, "z"),
      className: "fill-scene-plinth",
    });
  }
  if (camera[0] < x - half || camera[0] > x + half) {
    const fx = camera[0] < x ? x - half : x + half;
    faces.push({
      points: quad(fx, 0, z - half, fx, ph, z + half, "x"),
      className: "fill-scene-wall-shade",
    });
  }
  return (
    <g>
      {beam ? (
        <Poly
          p={p}
          points={[
            [x - 0.07, HALL.height, z],
            [x + 0.07, HALL.height, z],
            [x + 1.05, 0, z],
            [x - 1.05, 0, z],
          ]}
          fill={`url(#${ids.beam})`}
          opacity={lit ? 1 : 0.45}
        />
      ) : null}
      <Poly
        p={p}
        points={ring(x, 0.002, z, 1.25)}
        fill={`url(#${ids.pool})`}
        opacity={lit ? 1 : 0.55}
      />
      <Poly
        p={p}
        points={ring(x, 0.003, z, 0.75)}
        fill={`url(#${ids.shadow})`}
      />
      {faces.map((face, i) => (
        <Poly key={i} p={p} points={face.points} className={face.className} />
      ))}
      <Poly
        p={p}
        points={quad(x - half, ph, z - half, x + half, ph, z + half, "y")}
        className="fill-scene-plinth"
      />
      {onPlate
        ? silhouette(work.form, h).map((shape, i) => {
            const at = (sx: number, sy: number) =>
              `${(anchor[0] + sx * k).toFixed(1)},${(anchor[1] - sy * k).toFixed(1)}`;
            const cls = materialClass[work.material];
            const stroke =
              work.material === "frame"
                ? { strokeWidth: Math.max(1, k * 0.025) }
                : {};
            if (shape.kind === "disc") {
              const cx = anchor[0] + shape.cx * k;
              const cy = anchor[1] - shape.cy * k;
              if (shape.hole !== undefined) {
                const band = shape.r - shape.hole;
                return (
                  <circle
                    key={i}
                    cx={cx}
                    cy={cy}
                    r={(shape.r - band / 2) * k}
                    className={`fill-none ${strokeClass[work.material]}`}
                    strokeWidth={band * k}
                  />
                );
              }
              return (
                <circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r={shape.r * k}
                  className={cls}
                  {...stroke}
                />
              );
            }
            return (
              <polygon
                key={i}
                points={shape.points.map(([sx, sy]) => at(sx, sy)).join(" ")}
                className={cls}
                {...stroke}
              />
            );
          })
        : null}
      <Poly
        p={p}
        points={quad(
          side * (W - 0.01),
          1.32,
          z + 1.25,
          side * (W - 0.01),
          1.5,
          z + 1.52,
          "x"
        )}
        className="fill-scene-plinth"
      />
    </g>
  );
}

/**
 * A room of the show, drawn in plain SVG from the same vantage the 3D camera
 * takes: the poster before the canvas is ready, and the whole gallery with
 * the scene off, motion reduced, on low power, on phones and in print.
 */
export function RoomPlate({
  station,
  works,
  focus = 0,
  width = 1600,
  height = 900,
  id,
  tight = false,
  className,
}: {
  station: Station;
  works: readonly PlanWork[];
  /** The work in the light, or 0 for every work alike. */
  focus?: number;
  width?: number;
  height?: number;
  /** Unique per plate on the page: its gradients are named from it. */
  id: string;
  /**
   * A tall plate on a phone: open the lens only as far as a 5:4 frame and
   * let the room crop at the sides, so the work keeps its size.
   */
  tight?: boolean;
  className?: string;
}) {
  const view = vantage(station);
  const p = projector(view, width, height, tight ? 1.25 : 0);
  const bays = Math.max(1, works.length) + (station.kind === "empty" ? 1 : 0);
  const front = HALL.bay / 2;
  const back = bayCentre(bays - 1) - HALL.bay / 2;
  const cut = station.kind === "plan";
  const wallTop = cut ? HALL.planWall : HALL.height;
  const camera = view.position;
  const ids = {
    beam: `${id}-beam`,
    pool: `${id}-pool`,
    shadow: `${id}-shadow`,
    depth: `${id}-depth`,
  };
  const door = HALL.door.width / 2;
  const doorTop = Math.min(HALL.door.height, wallTop);

  /*
   * Painter's order: every work and every doorway wall, from far to near
   * along the axis, so the nearer covers the farther whichever way the eye
   * looks (down the hall from the entrance, or back up it from the exit).
   * Each bay's doorway wall is its entrance side, between it and the bay
   * before; the first bay has none.
   */
  const pieces: { z: number; key: string; kind: "work" | "door"; i: number }[] =
    [];
  for (let i = 0; i < bays; i++) {
    const n = i + 1;
    pieces.push({ z: plinthAt(n, sideOf(n)).z, key: `w${i}`, kind: "work", i });
    if (i > 0) {
      pieces.push({
        z: bayCentre(i) + HALL.bay / 2,
        key: `d${i}`,
        kind: "door",
        i,
      });
    }
  }
  pieces.sort((a, b) => Math.abs(b.z - camera[2]) - Math.abs(a.z - camera[2]));
  const outside = Math.abs(camera[0]) > W;
  const sideWall = (x: number) => (
    <Poly
      p={p}
      points={quad(x, 0, front, x, wallTop, back, "x")}
      className={x < 0 ? "fill-scene-wall-shade" : "fill-scene-wall"}
    />
  );
  const nearWall = camera[0] > 0 ? W : -W;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient id={ids.beam} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0"
            style={{ stopColor: "var(--color-scene-spot)" }}
            stopOpacity="0.5"
          />
          <stop
            offset="1"
            style={{ stopColor: "var(--color-scene-spot)" }}
            stopOpacity="0"
          />
        </linearGradient>
        <radialGradient id={ids.pool}>
          <stop
            offset="0"
            style={{ stopColor: "var(--color-scene-spot)" }}
            stopOpacity="0.85"
          />
          <stop
            offset="1"
            style={{ stopColor: "var(--color-scene-spot)" }}
            stopOpacity="0"
          />
        </radialGradient>
        <radialGradient id={ids.shadow}>
          <stop
            offset="0.35"
            style={{ stopColor: "var(--color-scene-shadow)" }}
          />
          <stop
            offset="1"
            style={{ stopColor: "var(--color-scene-shadow)" }}
            stopOpacity="0"
          />
        </radialGradient>
        <linearGradient id={ids.depth} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0"
            style={{ stopColor: "var(--color-scene-ceiling)" }}
          />
          <stop offset="1" style={{ stopColor: "var(--color-scene-floor)" }} />
        </linearGradient>
      </defs>
      <rect width={width} height={height} fill={`url(#${ids.depth})`} />
      {cut ? null : (
        <Poly
          p={p}
          points={quad(-W, HALL.height, front, W, HALL.height, back, "y")}
          className="fill-scene-ceiling"
        />
      )}
      <Poly
        p={p}
        points={quad(-W, 0, front, W, 0, back, "y")}
        className="fill-scene-floor"
      />
      {outside ? (
        sideWall(-nearWall)
      ) : (
        <>
          {sideWall(-W)}
          {sideWall(W)}
        </>
      )}
      <Poly
        p={p}
        points={quad(-W, 0, back, W, wallTop, back, "z")}
        className="fill-scene-wall-shade"
      />
      {pieces.map(({ key, kind, i, z }) => {
        const n = i + 1;
        if (kind === "door") {
          return (
            <g key={key} className="fill-scene-wall">
              <Poly p={p} points={quad(-W, 0, z, -door, wallTop, z, "z")} />
              <Poly p={p} points={quad(door, 0, z, W, wallTop, z, "z")} />
              {doorTop < wallTop ? (
                <Poly
                  p={p}
                  points={quad(-door, doorTop, z, door, wallTop, z, "z")}
                />
              ) : null}
            </g>
          );
        }
        const work = works[i];
        if (work) {
          return (
            <Work
              key={key}
              p={p}
              n={n}
              work={work}
              lit={focus === 0 || focus === n}
              ids={ids}
              camera={camera}
              beam={!cut}
            />
          );
        }
        return station.kind === "empty" && i === bays - 1 ? (
          <EmptyPlinth key={key} p={p} n={n} />
        ) : null;
      })}
      {outside ? sideWall(nearWall) : null}
    </svg>
  );
}

function EmptyPlinth({ p, n }: { p: Projector; n: number }) {
  const { x, z } = plinthAt(n, sideOf(n));
  const half = HALL.plinth.width / 2;
  const ph = HALL.plinth.height;
  return (
    <g>
      <Poly
        p={p}
        points={quad(x - half, 0, z + half, x + half, ph, z + half, "z")}
        className="fill-scene-plinth"
      />
      <Poly
        p={p}
        points={quad(x - half, ph, z - half, x + half, ph, z + half, "y")}
        className="fill-scene-plinth"
      />
    </g>
  );
}
