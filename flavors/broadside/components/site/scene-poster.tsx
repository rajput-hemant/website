import type * as React from "react";
import { COVER, type Plate } from "@/flavors/broadside/lib/plates";
import {
  FAN_AIR,
  FAN_LIFT,
  FAN_PIVOT,
  fanAngle,
  fanBounds,
  STACK_MAX,
} from "@/flavors/broadside/lib/scene/fan";
import {
  layoutPlate,
  PLATE_H,
  PLATE_W,
  titleMeasure,
} from "@/flavors/broadside/lib/scene/plate-layout";
import {
  FRAME_MARGIN,
  PERSPECTIVE,
  poses,
  type SceneRoute,
} from "@/flavors/broadside/lib/scene/poses";
import { SHEET_H, SHEET_W } from "@/flavors/broadside/lib/scene/sheet";

const deg = (rad: number) => `${((rad * 180) / Math.PI).toFixed(2)}deg`;

/** One printed plate, in plate pixels: the same layout the canvas prints. */
function PlateArt({ plate }: { plate: Plate }) {
  const layout = layoutPlate(plate, titleMeasure);
  return (
    <>
      <rect width={PLATE_W} height={PLATE_H} className="fill-scene-paper" />
      <g className="stroke-scene-ink" strokeOpacity="0.5" strokeWidth="2">
        {layout.marks.map(([x, y]) => (
          <path
            key={`${x}${y}`}
            d={`M${x - 9} ${y}H${x + 9}M${x} ${y - 9}V${y + 9}`}
          />
        ))}
      </g>
      <g
        className="fill-scene-ink font-sans"
        style={{ fontWeight: 600, letterSpacing: "0.14em" }}
      >
        <text x="40" y={layout.header.y} fontSize="22" opacity="0.75">
          {layout.header.left.toUpperCase()}
        </text>
        <text
          x={PLATE_W - 40}
          y={layout.header.y}
          fontSize="22"
          textAnchor="end"
          opacity="0.75"
        >
          {layout.header.right}
        </text>
      </g>
      <rect
        x="40"
        y={layout.rule.y}
        width={PLATE_W - 80}
        height="4"
        className="fill-scene-ink"
      />
      <g
        className="fill-scene-ink font-display"
        style={{
          fontWeight: 800,
          fontStretch: "112%",
          letterSpacing: "-0.03em",
        }}
      >
        {layout.title.map((line) => (
          <text key={line.y} x="40" y={line.y} fontSize={line.size}>
            {line.text}
          </text>
        ))}
      </g>
      <rect
        x={layout.block.x}
        y={layout.block.y}
        width={layout.block.w}
        height={layout.block.h}
        className="fill-scene-signal"
      />
      <svg
        x={layout.block.x}
        y={layout.block.y}
        width={layout.block.w}
        height={layout.block.h}
        overflow="hidden"
      >
        <text
          x={layout.numeral.x - layout.block.x}
          y={layout.numeral.y - layout.block.y}
          fontSize={layout.numeral.size}
          className="fill-on-signal font-display"
          style={{
            fontWeight: 900,
            fontStretch: "125%",
            letterSpacing: "-0.04em",
          }}
        >
          {layout.numeral.text}
        </text>
      </svg>
      <rect
        x="40"
        y={layout.footer.y - 34}
        width={PLATE_W - 80}
        height="2"
        className="fill-scene-ink"
      />
      <g
        className="fill-scene-ink font-sans"
        style={{ fontWeight: 600, letterSpacing: "0.1em" }}
      >
        <text x="40" y={layout.footer.y} fontSize="20" opacity="0.8">
          {layout.footer.left.toUpperCase()}
        </text>
        <text
          x={PLATE_W - 40}
          y={layout.footer.y}
          fontSize="20"
          textAnchor="end"
          opacity="0.8"
        >
          {layout.footer.right.toUpperCase()}
        </text>
      </g>
    </>
  );
}

/** The poster's box, centred in its slot, with a perspective that matches the scene camera. */
function PosterFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="[container-type:size] absolute inset-0">
      <div
        className="grid size-full place-items-center"
        style={{ perspective: `${(PERSPECTIVE * 100).toFixed(1)}cqh` }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * The sheet drawn flat: the same plate layout the canvas prints, set in
 * SVG and turned the way the 3D sheet rests, at the size the scene's camera
 * frames it (`fill`, the margin across, and a perspective that matches the
 * field of view), so the swap to the live sheet does not jump. It holds the
 * slot's box until the canvas is ready, and is the whole scene without
 * WebGL, with the scene off, or on low power.
 */
export function ScenePoster({
  plate,
  route,
}: {
  plate: Plate;
  route: SceneRoute;
}) {
  const pose = poses[route];
  const across = (pose.fill / FRAME_MARGIN) * 100;
  const down = pose.fill * (PLATE_W / PLATE_H) * 100;
  return (
    <PosterFrame>
      <svg
        viewBox={`0 0 ${PLATE_W} ${PLATE_H}`}
        aria-hidden
        focusable="false"
        style={{
          width: `min(${across.toFixed(2)}cqw, ${down.toFixed(2)}cqh)`,
          transform: `rotateY(${deg(pose.yaw)}) rotateX(${deg(pose.pitch)})`,
        }}
        className="block aspect-[3/4] overflow-visible drop-shadow-[0_24px_24px_rgb(12_13_11/0.22)]"
      >
        <PlateArt plate={plate} />
      </svg>
    </PosterFrame>
  );
}

/**
 * The run drawn flat (About): every plate, fanned about the same pivot as
 * the 3D stack (`lib/scene/fan.ts`) and framed the way its camera frames
 * it. Each plate turns by `--fan`, which a CSS view timeline on the slot
 * opens over the same stretch of scroll as the live stack (styles.css,
 * `.run-slot`); with motion off, or without scroll timelines, it rests
 * open. A plate pointed at, focused or picked (the run layer writes its
 * `--lift`) slides out of the fan along its own height, as in the scene.
 * Each plate carries its number, title and sheet (`data-fan-*`), so the
 * run layer can name it where there is no list beside the fan (the cover).
 */
export function StackPoster({ plates }: { plates: readonly Plate[] }) {
  const shown = plates.slice(0, STACK_MAX);
  const n = shown.length;
  const pose = poses.about;
  const box = fanBounds(n);
  // Plate pixels per world unit; SVG runs y down, the scene y up.
  const unit = PLATE_W / SHEET_W;
  const halfW = ((box.maxX - box.minX) / 2) * FAN_AIR;
  const halfH = ((box.maxY - box.minY) / 2) * FAN_AIR;
  const cx = (box.minX + box.maxX) / 2;
  const cy = (box.minY + box.maxY) / 2;
  const viewBox = [
    (cx - halfW) * unit,
    -(cy + halfH) * unit,
    2 * halfW * unit,
    2 * halfH * unit,
  ]
    .map((v) => v.toFixed(1))
    .join(" ");
  const reach = (FAN_PIVOT + SHEET_H / 2) * unit;
  // How far a picked plate slides out along its own height, as the 3D stack's.
  const lift = FAN_LIFT * unit;
  return (
    <PosterFrame>
      <svg
        viewBox={viewBox}
        aria-hidden
        focusable="false"
        style={{
          transform: `rotateY(${deg(pose.yaw)}) rotateX(${deg(pose.pitch)})`,
        }}
        className="block size-full overflow-visible drop-shadow-[0_18px_18px_rgb(12_13_11/0.2)]"
      >
        {shown.map((plate, i) => (
          <g
            key={plate.slug}
            data-fan-i={i}
            data-fan-n={`Nº ${plate.n}`}
            data-fan-slug={plate.slug}
            data-fan-title={plate.slug === COVER ? "The cover" : plate.title}
            data-fan-href={
              plate.slug === COVER ? undefined : `/projects/${plate.slug}`
            }
            className="run-plate"
            style={{
              transform: `rotate(calc(var(--fan, 1) * ${(-fanAngle(i, n) * 180) / Math.PI}deg)) translateY(calc(var(--lift, 0) * ${(-lift).toFixed(1)}px))`,
              transformBox: "view-box",
              transformOrigin: "0 0",
            }}
          >
            <g
              transform={`translate(${-PLATE_W / 2} ${-(reach + PLATE_H / 2)})`}
            >
              <PlateArt plate={plate} />
              <rect
                width={PLATE_W}
                height={PLATE_H}
                fill="none"
                strokeWidth="3"
                className="stroke-scene-ink"
                strokeOpacity="0.18"
              />
            </g>
          </g>
        ))}
      </svg>
    </PosterFrame>
  );
}
