import type * as React from "react";
import {
  composeBoard,
  composeMini,
  OWNER_ON_BOARD,
} from "@/flavors/timetable/lib/board";
import {
  EXTRAS,
  HOUSING,
  MODULE_GAP,
  poses,
  type Extra,
  type SceneRoute,
} from "@/flavors/timetable/lib/scene/poses";
import {
  PIVOT_Y,
  projector,
  RAIL,
  RAIL_LENGTH,
  type Vec3,
} from "@/flavors/timetable/lib/scene/projection";
import {
  BEZEL,
  bezelQuads,
  bottomOf,
  faceQuad,
  PLATE,
  RIM,
  rowsOf,
  rowSpan,
  stripeQuad,
  trayQuads,
  Z,
  type Quad,
} from "@/flavors/timetable/lib/scene/sign";

import { SiteIdentityText } from "@/components/semantic/identity/site-identity";

const { W, H, D } = HOUSING;
/** The poster's height in viewBox units; its width follows the slot. */
const VB = 1000;
/** Local drawing units per sign unit inside a plane group. */
const U = 100;

const fill = (token: string) => `var(${token})`;

/**
 * The indicator as a static drawing: the poster before WebGL is ready, and
 * the permanent fallback without it. Every edge is projected through the
 * live scene's own camera (`lib/scene/projection.ts`) at the slot's aspect,
 * so when the scene takes over nothing moves: the same rail, rods, bezel,
 * trays and lettering land on the same pixels. It reads the same board too.
 */
export function ScenePoster({
  route,
  board,
  aspect,
}: {
  route: SceneRoute;
  board?: string | undefined;
  /** The slot's width over its height, which the slot holds fixed. */
  aspect: number;
}) {
  const pose = poses[route];
  const mini = Boolean(pose.mini);
  const { rows, yellowFrom, yellowRow } = (mini ? composeMini : composeBoard)(
    board ?? pose.board
  );
  const { at, facing } = projector(pose, aspect);
  const vw = VB * aspect;
  const px = (p: Vec3): [number, number] => {
    const [u, v] = at(p);
    return [u * vw, v * VB];
  };
  const poly = (points: Vec3[]) =>
    points
      .map((p) => {
        const [x, y] = px(p);
        return `${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(" ");
  const quadAt = ({ x0, y0, x1, y1 }: Quad, z: number) =>
    poly([
      [x0, y1, z],
      [x1, y1, z],
      [x1, y0, z],
      [x0, y0, z],
    ]);
  /**
   * An SVG matrix for drawing in the sign's plane at depth `z`: local x to
   * the right and y down, in hundredths of a sign unit, from `(x, y)`. It
   * is fitted over `span` around the origin, so small parts (one module)
   * land within a fraction of a pixel of the true perspective.
   */
  const plane = (x: number, y: number, z: number, span = 0.5) => {
    const [ox, oy] = px([x, y, z]);
    const [ax, ay] = px([x + span, y, z]);
    const [bx, by] = px([x, y - span, z]);
    const k = 1 / (span * U);
    const m = [(ax - ox) * k, (ay - oy) * k, (bx - ox) * k, (by - oy) * k].map(
      (n) => n.toFixed(5)
    );
    return `matrix(${m.join(" ")} ${ox.toFixed(2)} ${oy.toFixed(2)})`;
  };

  // The rail runs parallel to the sign at rest, past both edges.
  const r = RAIL / 2;
  const l = RAIL_LENGTH / 2;
  const railFront = poly([
    [-l, PIVOT_Y + r, r],
    [l, PIVOT_Y + r, r],
    [l, PIVOT_Y - r, r],
    [-l, PIVOT_Y - r, r],
  ]);
  const railUnder = poly([
    [-l, PIVOT_Y - r, r],
    [l, PIVOT_Y - r, r],
    [l, PIVOT_Y - r, -r],
    [-l, PIVOT_Y - r, -r],
  ]);

  // The housing box: the faces that turn towards the camera.
  const top = H / 2;
  const bottom = bottomOf(mini);
  const mid = (top + bottom) / 2;
  const box: { key: string; show: boolean; points: Vec3[]; token: string }[] = [
    {
      key: "right",
      show: facing([W / 2, mid, 0], [1, 0, 0]),
      points: [
        [W / 2, top, D / 2],
        [W / 2, top, -D / 2],
        [W / 2, bottom, -D / 2],
        [W / 2, bottom, D / 2],
      ],
      token: "--color-housing-side",
    },
    {
      key: "left",
      show: facing([-W / 2, mid, 0], [-1, 0, 0]),
      points: [
        [-W / 2, top, -D / 2],
        [-W / 2, top, D / 2],
        [-W / 2, bottom, D / 2],
        [-W / 2, bottom, -D / 2],
      ],
      token: "--color-housing-side",
    },
    {
      key: "top",
      show: facing([0, top, 0], [0, 1, 0]),
      points: [
        [-W / 2, top, -D / 2],
        [W / 2, top, -D / 2],
        [W / 2, top, D / 2],
        [-W / 2, top, D / 2],
      ],
      token: "--color-housing-top",
    },
    {
      key: "bottom",
      show: facing([0, bottom, 0], [0, -1, 0]),
      points: [
        [-W / 2, bottom, D / 2],
        [W / 2, bottom, D / 2],
        [W / 2, bottom, -D / 2],
        [-W / 2, bottom, -D / 2],
      ],
      token: "--color-housing-side",
    },
  ];

  // The bezel's inner walls, between the face and its front.
  const front = D / 2 + BEZEL.depth;
  const inner = faceQuad(mini);
  const walls: { key: string; show: boolean; points: Vec3[] }[] = [
    {
      key: "top",
      show: facing([0, inner.y1, front], [0, -1, 0]),
      points: [
        [inner.x0, inner.y1, front],
        [inner.x1, inner.y1, front],
        [inner.x1, inner.y1, D / 2],
        [inner.x0, inner.y1, D / 2],
      ],
    },
    {
      key: "bottom",
      show: facing([0, inner.y0, front], [0, 1, 0]),
      points: [
        [inner.x0, inner.y0, D / 2],
        [inner.x1, inner.y0, D / 2],
        [inner.x1, inner.y0, front],
        [inner.x0, inner.y0, front],
      ],
    },
    {
      key: "left",
      show: facing([inner.x0, mid, front], [1, 0, 0]),
      points: [
        [inner.x0, inner.y1, front],
        [inner.x0, inner.y1, D / 2],
        [inner.x0, inner.y0, D / 2],
        [inner.x0, inner.y0, front],
      ],
    },
    {
      key: "right",
      show: facing([inner.x1, mid, front], [-1, 0, 0]),
      points: [
        [inner.x1, inner.y1, D / 2],
        [inner.x1, inner.y1, front],
        [inner.x1, inner.y0, front],
        [inner.x1, inner.y0, D / 2],
      ],
    },
  ];

  const rod = 0.044;
  const gradient = `tt-face-${route}`;
  // Plate lettering: one cell and its gap per character, as on the scene.
  const plateGap = PLATE.w * 0.14;
  const plateFont = PLATE.h * U * 0.62;
  const plateSpacing = (PLATE.w + plateGap) * U - plateFont * 0.6;
  // The atlas sets the cap height on the cell's centre line.
  const plateBaseline = PLATE.h * U * 0.717;

  return (
    <svg
      viewBox={`0 0 ${vw.toFixed(2)} ${VB}`}
      preserveAspectRatio="none"
      className="size-full"
    >
      <defs>
        <linearGradient
          id={gradient}
          gradientUnits="userSpaceOnUse"
          x1="0"
          x2="0"
          y1={px([0, inner.y1, Z.face])[1].toFixed(2)}
          y2={px([0, inner.y0, Z.face])[1].toFixed(2)}
        >
          <stop offset="0" stopColor={fill("--color-face-top")} />
          <stop offset="1" stopColor={fill("--color-face-bottom")} />
        </linearGradient>
      </defs>

      <polygon points={railUnder} fill={fill("--color-housing-side")} />
      <polygon points={railFront} fill={fill("--color-rail")} />

      <g fill={fill("--color-rail")}>
        {[-HOUSING.rodX, HOUSING.rodX].map((x) => (
          <polygon
            key={x}
            points={poly([
              [x - rod / 2, PIVOT_Y, 0],
              [x + rod / 2, PIVOT_Y, 0],
              [x + rod / 2, top, 0],
              [x - rod / 2, top, 0],
            ])}
          />
        ))}
      </g>

      {box
        .filter((face) => face.show)
        .map((face) => (
          <polygon
            key={face.key}
            points={poly(face.points)}
            fill={fill(face.token)}
          />
        ))}

      <polygon
        points={quadAt({ x0: -W / 2, x1: W / 2, y0: bottom, y1: top }, D / 2)}
        fill={fill("--color-housing")}
      />
      <polygon points={quadAt(inner, Z.face)} fill={`url(#${gradient})`} />
      {walls
        .filter((wall) => wall.show)
        .map((wall) => (
          <polygon
            key={wall.key}
            points={poly(wall.points)}
            fill={fill("--color-tray")}
          />
        ))}
      {bezelQuads(mini).map((q, i) => (
        <polygon
          key={i}
          points={quadAt(q, front)}
          fill={fill("--color-bezel")}
        />
      ))}
      <polygon points={quadAt(RIM, Z.rim)} fill={fill("--color-rim")} />

      {trayQuads(mini).map((q, i) => (
        <polygon
          key={i}
          points={quadAt(q, Z.tray)}
          fill={fill("--color-tray")}
        />
      ))}

      <g
        fill={fill("--color-plate-ink")}
        fontFamily="var(--font-overpass-mono), monospace"
        fontWeight="700"
        fontSize={plateFont.toFixed(2)}
        letterSpacing={plateSpacing.toFixed(2)}
      >
        <g
          transform={plane(
            -W / 2 + PLATE.inset,
            PLATE.y + PLATE.h / 2,
            Z.print
          )}
        >
          <text x={(PLATE.w * U - plateFont * 0.6) / 2} y={plateBaseline}>
            {pose.plate}
          </text>
        </g>
        <g
          transform={plane(W / 2 - PLATE.inset, PLATE.y + PLATE.h / 2, Z.print)}
        >
          <text
            x={-(PLATE.w * U - plateFont * 0.6) / 2 + plateSpacing}
            y={plateBaseline}
            textAnchor="end"
          >
            <SiteIdentityText field="handle" upper />
          </text>
        </g>
      </g>

      {rowsOf(mini).map((row, r) => {
        const span = rowSpan(row);
        const text = rows[r] ?? "";
        const w = row.w * U;
        const h = row.h * U;
        return (
          <g key={r}>
            {Array.from({ length: row.n }, (_, i) => {
              const x = -span / 2 + i * (row.w + MODULE_GAP);
              const char = text[i] ?? " ";
              return (
                <g
                  key={i}
                  transform={plane(x, row.y + row.h / 2, Z.module, row.w)}
                >
                  <rect width={w} height={h / 2} fill="#282f35" />
                  <rect y={h / 2} width={w} height={h / 2} fill="#21272c" />
                  <rect y={h / 2 - 0.6} width={w} height="1.2" fill="#0a0c0e" />
                  {char === " " ? null : (
                    <text
                      x={w / 2}
                      y={h / 2 + h * 0.215}
                      textAnchor="middle"
                      fontFamily="var(--font-overpass-mono), monospace"
                      fontWeight="700"
                      fontSize={(h * 0.62).toFixed(2)}
                      fill={
                        r === yellowRow && i >= yellowFrom
                          ? "#ffc20e"
                          : "#f4f6f7"
                      }
                    >
                      {char}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}

      <polygon
        points={quadAt(stripeQuad(mini), Z.print)}
        fill={fill("--color-stripe")}
      />

      {pose.extra ? (
        <g transform={plane(-W / 2, H / 2, 0)}>
          <PosterExtra extra={pose.extra} open={board === OWNER_ON_BOARD} />
        </g>
      ) : null}
    </svg>
  );
}

/**
 * The route's object beside the indicator, drawn at rest in the housing's
 * plane (hundredths of a sign unit from its top-left corner, y down): the
 * clock reads 10:10, the beacon is unlit, the leaflet is folded and the
 * padlock is shut until `open` (the owner is signed in).
 */
function PosterExtra({ extra, open }: { extra: Extra; open: boolean }) {
  const S = U;
  const at = (x: number, y: number): readonly [number, number] => [
    (x + W / 2) * S,
    (H / 2 - y) * S,
  ];
  const rail = (H / 2 - PIVOT_Y) * S;
  const hanger = (from: number, y: number): React.ReactNode => (
    <line
      y1={from}
      y2={rail - y}
      stroke={fill("--color-rail")}
      strokeWidth={0.04 * S}
    />
  );
  if (extra === "clock") {
    const { r } = EXTRAS.clock;
    const [x, y] = at(EXTRAS.clock.x, H / 2 - r - 0.08);
    const R = r * S;
    return (
      <g transform={`translate(${x} ${y})`}>
        {hanger(-R, y)}
        <circle r={R + 0.05 * S} fill={fill("--color-housing")} />
        <circle r={R} fill="#f4f6f7" />
        {Array.from({ length: 12 }, (_, i) => (
          <rect
            key={i}
            x={-0.02 * S}
            y={-R * 0.82 - 0.065 * S}
            width={0.04 * S}
            height={0.13 * S}
            fill="#14191e"
            transform={`rotate(${i * 30})`}
          />
        ))}
        <rect
          x={-0.03 * S}
          y={-R * 0.62 + 0.06 * S}
          width={0.06 * S}
          height={R * 0.62}
          fill="#14191e"
          transform="rotate(305)"
        />
        <rect
          x={-0.0225 * S}
          y={-R * 0.9 + 0.06 * S}
          width={0.045 * S}
          height={R * 0.9}
          fill="#14191e"
          transform="rotate(60)"
        />
      </g>
    );
  }
  if (extra === "beacon") {
    const { x: bx, h } = EXTRAS.beacon;
    const [x, y] = at(bx, H / 2);
    return (
      <g transform={`translate(${x} ${y})`}>
        <rect
          x={-0.14 * S}
          y={-0.06 * S}
          width={0.28 * S}
          height={0.06 * S}
          fill={fill("--color-bezel")}
        />
        <rect
          x={-0.105 * S}
          y={-h * S}
          width={0.21 * S}
          height={(h - 0.06) * S}
          rx={0.03 * S}
          fill="#ffb000"
          opacity="0.82"
        />
      </g>
    );
  }
  if (extra === "leaflet") {
    const { panel } = EXTRAS.leaflet;
    const [pw, ph] = panel;
    const [x, y] = at(EXTRAS.leaflet.x, H / 2 - ph / 2 - 0.2);
    return (
      <g transform={`translate(${x} ${y})`}>
        {hanger((-ph / 2) * S, y)}
        <rect
          x={(-pw / 2) * S}
          y={(-ph / 2) * S}
          width={pw * S}
          height={ph * S}
          fill="#ffc20e"
        />
        <rect
          x={(pw / 2) * S}
          y={(-ph / 2) * S + 2}
          width="5"
          height={ph * S - 4}
          fill="#c9ced3"
        />
      </g>
    );
  }
  const { w, h } = EXTRAS.padlock;
  const [x, y] = at(EXTRAS.padlock.x, 0.05);
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x={-0.61 * S}
        y={(-h / 2 - 0.105) * S}
        width={0.72 * S}
        height={0.05 * S}
        fill={fill("--color-housing")}
      />
      <path
        transform={open ? `translate(0 ${-0.13 * S})` : undefined}
        d={`M${-0.15 * S} ${(-h / 2) * S}a${0.15 * S} ${0.15 * S} 0 0 1 ${0.3 * S} 0`}
        fill="none"
        stroke="#9aa4ad"
        strokeWidth={0.07 * S}
      />
      <rect
        x={(-w / 2) * S}
        y={(-h / 2) * S}
        width={w * S}
        height={h * S}
        rx="3"
        fill="#c9a227"
      />
      <circle cy={0.02 * S} r={0.035 * S} fill="#14191e" />
    </g>
  );
}
