import type { Plate } from "@/flavors/broadside/lib/plates";
import {
  layoutPlate,
  PLATE_H,
  PLATE_W,
} from "@/flavors/broadside/lib/scene/plate-layout";
import { poses, type SceneRoute } from "@/flavors/broadside/lib/scene/poses";

/** Anybody at the plate's width runs about this many ems per glyph. */
const ADVANCE = 0.62;

const deg = (rad: number) => `${((rad * 180) / Math.PI).toFixed(2)}deg`;

/**
 * The sheet drawn flat: the same plate layout the canvas prints, set in
 * SVG and turned the way the 3D sheet rests. It holds the slot's box until
 * the canvas is ready, and is the whole scene without WebGL, with the scene
 * off, or on low power.
 */
export function ScenePoster({
  plate,
  route,
}: {
  plate: Plate;
  route: SceneRoute;
}) {
  const layout = layoutPlate(
    plate,
    (text, size) => text.length * size * ADVANCE
  );
  const pose = poses[route];
  return (
    <div className="absolute inset-0 grid place-items-center [perspective:1100px]">
      <svg
        viewBox={`0 0 ${PLATE_W} ${PLATE_H}`}
        aria-hidden
        focusable="false"
        style={{
          height: `${pose.fill * 100}%`,
          transform: `rotateY(${deg(pose.yaw)}) rotateX(${deg(pose.pitch)})`,
        }}
        className="block aspect-[3/4] max-w-full overflow-visible drop-shadow-[0_30px_30px_rgb(12_13_11/0.28)]"
      >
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
      </svg>
    </div>
  );
}
