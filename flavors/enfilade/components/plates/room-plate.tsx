import * as React from "react";
import {
  sideOf,
  type Material,
  type Side,
} from "@/flavors/enfilade/lib/gallery";
import {
  pieceDepth,
  silhouette,
  workHeight,
  workTurn,
} from "@/flavors/enfilade/lib/scene/forms";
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
import { cn } from "@/flavors/enfilade/lib/utils";

const W = HALL.width / 2;

/*
 * How each material takes the light on paper, as the 3D room's materials
 * do: bronze is metal and throws back the warm spot, plaster is matte and
 * pale, basalt drinks the light, the wire frame is edges only. A face's
 * colour is its material, warmed by the key and dimmed toward the umbra
 * by how far it turns from the light.
 */
const warmth: Record<Material, number> = {
  bronze: 70,
  plaster: 58,
  basalt: 22,
  frame: 0,
};

function lit(material: Material, light: number, patina = 0) {
  // A face turned right away from the key falls nearly to the umbra, as
  // the live rooms' turned faces do; a face square to it keeps all its own.
  const keep = Math.min(100, Math.round(12 + light * 104));
  const warm = Math.round(light * warmth[material]);
  // Age weathers the cast toward verdigris, the oldest work most (as the
  // 3D room's PATINA does).
  const aged = Math.round((patina / 9) * 32);
  // Short names for the plate's tokens (set on `.room-plate`), as a plate
  // writes this a few hundred times into the page.
  const cast = `color-mix(in srgb,var(--p-${material}) ${100 - aged}%,var(--pv))`;
  return `color-mix(in srgb,color-mix(in srgb,${cast} ${100 - warm}%,var(--pk)) ${keep}%,var(--pu))`;
}

/** Twice a polygon's area, from its `points` (0 for a face seen edge-on). */
function area2(d: string) {
  const xy = d.split(" ").map((pair) => pair.split(",").map(Number));
  let sum = 0;
  for (let i = 0; i < xy.length; i++) {
    const [x0 = 0, y0 = 0] = xy[i] ?? [];
    const [x1 = 0, y1 = 0] = xy[(i + 1) % xy.length] ?? [];
    sum += x0 * y1 - x1 * y0;
  }
  return Math.abs(sum);
}

/** The notches in a plinth, as the 3D room cuts them (metres). */
const NOTCH = { width: 0.024, height: 0.11, step: 0.064, drop: 0.1 };

const sub3 = (a: Vec3, b: Vec3): Vec3 => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
const dot3 = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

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
  reveal = false,
}: {
  p: Projector;
  points: readonly Vec3[];
  className?: string;
  fill?: string;
  opacity?: number;
  /** After hours, edge the face with a trace of the spot so the room reads. */
  reveal?: boolean;
}) {
  const d = p.polygon(points);
  if (!d) return null;
  // A face seen edge-on draws nothing unless it has an edge to stroke.
  if (!reveal && !className?.includes("stroke") && area2(d) < 0.1) return null;
  return (
    <polygon
      points={d}
      className={className}
      fill={fill}
      opacity={opacity}
      style={
        reveal
          ? { stroke: "var(--color-scene-reveal)", strokeWidth: 1.2 }
          : undefined
      }
    />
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
  ids: { beam: string; pool: string; shadow: string; orb: string };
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
  // The faces the eye sees carry the notches: one per tool in the stack.
  const notchFaces: { axis: "x" | "z"; at: number }[] = [];
  if (camera[2] > z + half || camera[2] < z - half) {
    notchFaces.push({ axis: "z", at: camera[2] > z ? z + half : z - half });
  }
  if (camera[0] < x - half || camera[0] > x + half) {
    notchFaces.push({ axis: "x", at: camera[0] < x ? x - half : x + half });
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
      {notchFaces.flatMap((face) =>
        Array.from({ length: work.tools }, (_, k) => {
          const along = (k - (work.tools - 1) / 2) * NOTCH.step;
          const y0 = ph - NOTCH.drop - NOTCH.height / 2;
          const y1 = y0 + NOTCH.height;
          const w = NOTCH.width / 2;
          const points =
            face.axis === "z"
              ? quad(
                  x + along - w,
                  y0,
                  face.at,
                  x + along + w,
                  y1,
                  face.at,
                  "z"
                )
              : quad(
                  face.at,
                  y0,
                  z + along - w,
                  face.at,
                  y1,
                  z + along + w,
                  "x"
                );
          return (
            <Poly
              key={`${face.axis}${k}`}
              p={p}
              points={points}
              className="fill-scene-notch"
            />
          );
        })
      )}
      <Poly
        p={p}
        points={quad(x - half, ph, z - half, x + half, ph, z + half, "y")}
        className="fill-scene-plinth"
      />
      {onPlate ? (
        <WorkBody
          p={p}
          work={work}
          at={top}
          side={side}
          camera={camera}
          id={ids.orb}
        />
      ) : null}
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
    orb: `${id}-orb`,
    vignette: `${id}-vignette`,
  };
  // One sphere gradient per cast and patina in the hang.
  const casts = [
    ...new Map(
      works.map((work) => [
        `${work.material}-${work.patina}`,
        { material: work.material, patina: work.patina },
      ])
    ).entries(),
  ];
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
      reveal
    />
  );
  const nearWall = camera[0] > 0 ? W : -W;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      focusable="false"
      className={cn("room-plate", className)}
    >
      <defs>
        <linearGradient id={ids.beam} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0"
            style={{
              stopColor: "var(--color-scene-spot)",
              stopOpacity: "var(--plate-beam, 0.5)",
            }}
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
        {/* The house lights down: the room falls away from the lit works. */}
        <radialGradient id={ids.vignette} cx="0.55" cy="0.55" r="0.75">
          <stop
            offset="0.35"
            style={{ stopColor: "var(--color-scene-vignette)" }}
            stopOpacity="0"
          />
          <stop
            offset="1"
            style={{ stopColor: "var(--color-scene-vignette)" }}
          />
        </radialGradient>
        {casts.map(([key, { material, patina }]) => (
          <radialGradient
            key={key}
            id={`${ids.orb}-${key}`}
            cx="0.38"
            cy="0.3"
            r="0.75"
          >
            <stop offset="0" style={{ stopColor: lit(material, 1, patina) }} />
            <stop
              offset="0.55"
              style={{ stopColor: lit(material, 0.55, patina) }}
            />
            <stop
              offset="1"
              style={{ stopColor: lit(material, 0.08, patina) }}
            />
          </radialGradient>
        ))}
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
      <rect width={width} height={height} fill={`url(#${ids.vignette})`} />
      {pieces.map(({ key, kind, i, z }) => {
        const n = i + 1;
        if (kind === "door") {
          return (
            <g
              key={key}
              className="fill-scene-wall"
              style={{
                stroke: "var(--color-scene-reveal)",
                strokeWidth: 1.2,
              }}
            >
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
          <EmptyPlinth key={key} p={p} n={n} ids={ids} beam={!cut} />
        ) : null;
      })}
      {outside ? sideWall(nearWall) : null}
    </svg>
  );
}

/** The bay past the last work: a bare plinth, still under its light. */
function EmptyPlinth({
  p,
  n,
  ids,
  beam,
}: {
  p: Projector;
  n: number;
  ids: { beam: string; pool: string; shadow: string };
  beam: boolean;
}) {
  const { x, z } = plinthAt(n, sideOf(n));
  const half = HALL.plinth.width / 2;
  const ph = HALL.plinth.height;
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
        />
      ) : null}
      <Poly p={p} points={ring(x, 0.002, z, 1.25)} fill={`url(#${ids.pool})`} />
      <Poly
        p={p}
        points={ring(x, 0.003, z, 0.75)}
        fill={`url(#${ids.shadow})`}
      />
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

type Face = { points: Vec3[]; light: number; far: number };

/**
 * A work as the solid the 3D room extrudes: each piece's front, back and
 * sides, turned as the work is turned, cast through the same pinhole and
 * shaded by how each face meets the spot. Faces turned away are dropped
 * and the rest drawn far to near, so the orbit's stops show a different
 * body. The ring is its tube and the orb a lit sphere.
 */
function WorkBody({
  p,
  work,
  at,
  side,
  camera,
  id,
}: {
  p: Projector;
  work: PlanWork;
  at: Vec3;
  side: Side;
  camera: Vec3;
  id: string;
}) {
  const turn = workTurn(side);
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  // Local to world, as three.js turns a group about y.
  const place = (x: number, y: number, z: number): Vec3 => [
    at[0] + x * cos + z * sin,
    at[1] + y,
    at[2] - x * sin + z * cos,
  ];
  const turnNormal = (x: number, y: number, z: number): Vec3 => [
    x * cos + z * sin,
    y,
    -x * sin + z * cos,
  ];
  // The spot hangs over the work and leans in from the middle of the hall.
  const toLight: Vec3 = (() => {
    const v: Vec3 = [-side * 0.5, 0.9, 0.4];
    const l = Math.hypot(...v);
    return [v[0] / l, v[1] / l, v[2] / l];
  })();
  const k = p.scaleAt(at);
  const frame = work.material === "frame";
  const faces: Face[] = [];
  const round: React.ReactNode[] = [];

  silhouette(work.form, workHeight(work.height), work.tools).forEach(
    (shape, s) => {
      if (shape.kind === "disc") {
        const centre = place(shape.cx, shape.cy, 0);
        const c = p.toPlate(p.toCamera(centre));
        if (!c) return;
        const kc = p.scaleAt(centre);
        if (shape.hole === undefined) {
          round.push(
            <circle
              key={`d${s}`}
              cx={c[0].toFixed(1)}
              cy={c[1].toFixed(1)}
              r={(shape.r * kc).toFixed(1)}
              fill={
                frame ? "none" : `url(#${id}-${work.material}-${work.patina})`
              }
              className={frame ? "stroke-scene-frame" : undefined}
              strokeWidth={frame ? Math.max(1, kc * 0.025) : undefined}
            />
          );
          return;
        }
        // The ring's tube: its centre line in perspective, drawn as a band
        // in shade with a lit crest along its upper side.
        const tube = (shape.r - shape.hole) / 2;
        const radius = shape.r - tube;
        const line: Vec3[] = Array.from({ length: 28 }, (_, i) => {
          const a = (i / 28) * Math.PI * 2;
          return place(
            shape.cx + Math.cos(a) * radius,
            shape.cy + Math.sin(a) * radius,
            0
          );
        });
        const d = p.polygon(line);
        if (!d) return;
        const width = 2 * tube * kc;
        round.push(
          <g key={`r${s}`} fill="none">
            <polygon
              points={d}
              stroke={frame ? undefined : lit(work.material, 0.18, work.patina)}
              className={frame ? "stroke-scene-frame" : undefined}
              strokeWidth={frame ? Math.max(1, kc * 0.025) : width}
            />
            {frame ? null : (
              <polygon
                points={d}
                stroke={lit(work.material, 0.9, work.patina)}
                strokeWidth={width * 0.45}
                transform={`translate(${(-side * width * 0.12).toFixed(1)} ${(-width * 0.22).toFixed(1)})`}
              />
            )}
          </g>
        );
        return;
      }
      const depth = pieceDepth(work.form, shape);
      const pts = shape.points;
      let area = 0;
      pts.forEach(([x0, y0], i) => {
        const next = pts[(i + 1) % pts.length];
        if (next) area += x0 * next[1] - next[0] * y0;
      });
      const wind = area >= 0 ? 1 : -1;
      const front = pts.map(([x, y]) => place(x, y, depth / 2));
      const back = pts.map(([x, y]) => place(x, y, -depth / 2));
      const add = (points: Vec3[], normal: Vec3) => {
        let cx = 0;
        let cy = 0;
        let cz = 0;
        for (const q of points) {
          cx += q[0];
          cy += q[1];
          cz += q[2];
        }
        const centre: Vec3 = [
          cx / points.length,
          cy / points.length,
          cz / points.length,
        ];
        const view = sub3(camera, centre);
        // The wire frame shows every edge; a solid only the faces toward the eye.
        if (!frame && dot3(normal, view) <= 0) return;
        faces.push({
          points,
          light: 0.12 + 0.88 * Math.max(0, dot3(normal, toLight)) ** 0.8,
          far: Math.hypot(...view),
        });
      };
      add(front, turnNormal(0, 0, 1));
      add([...back].reverse(), turnNormal(0, 0, -1));
      pts.forEach(([x0, y0], i) => {
        const next = pts[(i + 1) % pts.length];
        const a = front[i];
        const b = front[(i + 1) % pts.length];
        const c = back[(i + 1) % pts.length];
        const e = back[i];
        if (!next || !a || !b || !c || !e) return;
        const dx = next[0] - x0;
        const dy = next[1] - y0;
        const l = Math.hypot(dx, dy) || 1;
        add([a, b, c, e], turnNormal((wind * dy) / l, (-wind * dx) / l, 0));
      });
    }
  );
  faces.sort((a, b) => b.far - a.far);

  return (
    <g>
      {faces.map((face, i) => {
        const d = p.polygon(face.points);
        if (!d) return null;
        // The work in progress is a translucent solid with its edges drawn,
        // as the 3D room shows it: a faint pane of its colour, then the edge.
        return frame ? (
          <polygon
            key={i}
            points={d}
            fillOpacity={0.09}
            className="fill-scene-frame stroke-scene-frame"
            strokeWidth={Math.max(1, k * 0.02)}
            strokeLinejoin="round"
          />
        ) : (
          <polygon
            key={i}
            points={d}
            fill={lit(work.material, face.light, work.patina)}
            stroke={lit(work.material, face.light, work.patina)}
            strokeWidth="0.6"
            strokeLinejoin="round"
          />
        );
      })}
      {round}
    </g>
  );
}
