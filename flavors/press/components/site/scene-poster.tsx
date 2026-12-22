import {
  posesFor,
  printFor,
  type SceneRoute,
} from "@/flavors/press/lib/scene/poses";
import {
  POSTER_H,
  POSTER_W,
  projectPress,
  svgPoints,
} from "@/flavors/press/lib/scene/poster-projection";

import { getSiteIdentity } from "@/lib/data";

/** Where the live callouts end: their label column (scene/world.tsx). */
const COLUMN = 444;

/**
 * The press as the live camera first sees it on this route: the same drums,
 * frames, feed board and sheet, peeled and turned by the route's pose,
 * projected through the same camera (`lib/scene/poster-projection.ts`), with
 * the same print on the sheet. It is the poster before the canvas is ready
 * and the whole scene without WebGL, with motion reduced, or on low power,
 * so the swap to the live press changes nothing but the light.
 */
export async function ScenePoster({
  route,
  callouts = true,
}: {
  route: SceneRoute;
  /** The callouts; a rail's small press goes without them. */
  callouts?: boolean;
}) {
  const pose = posesFor((await getSiteIdentity()).initials)[route];
  const print = printFor(pose, null, []);
  const press = projectPress(pose);
  const glyphSize = Math.min(
    400,
    Math.floor((400 * 900) / Math.max(1, print.glyph.length * 230))
  );
  // The plates' offsets on the sheet (scene/print.ts), far out when spoiled.
  const k = pose.spoiled ? 3.5 : 1;
  const [sheetNo = "", job = ""] = pose.slug.split("  /  ");
  const labels = [
    { at: press.anchors.p1, name: "P1 drum", note: "interface" },
    { at: press.anchors.p2, name: "P2 drum", note: "systems" },
    { at: press.anchors.sheet, name: sheetNo, note: job },
  ];
  const clip = `press-sheet-${route}`;
  const shade = `press-shade-${route}`;

  return (
    <svg
      viewBox={`0 0 ${POSTER_W} ${POSTER_H}`}
      aria-hidden
      focusable="false"
      className="block h-full w-full overflow-visible"
    >
      <defs>
        <clipPath id={clip}>
          <polygon points={svgPoints(press.sheet)} />
        </clipPath>
        <radialGradient id={shade}>
          <stop offset="0" stopColor="#0b1020" stopOpacity="0.3" />
          <stop offset="0.55" stopColor="#0b1020" stopOpacity="0.12" />
          <stop offset="1" stopColor="#0b1020" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse
        cx={press.ground.cx}
        cy={press.ground.cy}
        rx={press.ground.rx}
        ry={press.ground.ry}
        fill={`url(#${shade})`}
      />
      <g className="stroke-ink [stroke-width:1.2] [stroke-linejoin:round]">
        <polygon className="fill-shade" points={svgPoints(press.board)} />
        {press.frames.map((frame, i) => (
          <polygon key={i} className="fill-shade" points={svgPoints(frame)} />
        ))}
        <polygon
          className="fill-[color-mix(in_srgb,var(--color-blue)_80%,var(--color-paper))]"
          points={svgPoints(press.drums.p2)}
        />
      </g>
      <polyline
        className="fill-none stroke-sheet [stroke-width:3] opacity-45 [stroke-linecap:round]"
        points={svgPoints(press.drums.p2Shine)}
      />

      <polygon
        className="fill-sheet stroke-ink [stroke-width:1.2] [stroke-linejoin:round]"
        points={svgPoints(press.sheet)}
      />
      <g clipPath={`url(#${clip})`}>
        <g transform={`matrix(${press.print.body.join(" ")})`}>
          <rect
            className="fill-yellow blend"
            x="63"
            y="330"
            width="470"
            height="420"
          />
          <path
            className="fill-none stroke-blue [stroke-width:16] blend"
            d={print.bars
              .map((bar, i) =>
                bar > 0
                  ? `M${622 + 4 * k} ${Math.round(496 + i * 47.2)}h${Math.round(315 * Math.min(1, bar))}`
                  : ""
              )
              .join("")}
          />
        </g>
        <g transform={`matrix(${press.print.glyph.join(" ")})`}>
          <text
            className="fill-pink font-sans font-black blend"
            x={36 - 12 * k}
            y={400 - 8 * k}
            fontSize={glyphSize}
            letterSpacing="-24"
          >
            {print.glyph}
          </text>
          <text
            className="fill-blue font-sans font-black blend"
            x={36 + 8 * k}
            y={400 + 5 * k}
            fontSize={glyphSize}
            letterSpacing="-24"
          >
            {print.glyph}
          </text>
        </g>
        <g transform={`matrix(${press.print.slug.join(" ")})`}>
          <text
            className="fill-ink font-mono [font-weight:500]"
            x="44"
            y="862"
            fontSize="26"
          >
            {print.slug}
          </text>
        </g>
      </g>
      {press.curl.length > 0 ? (
        <polygon
          className="fill-shade stroke-ink [stroke-width:1] [stroke-linejoin:round]"
          points={svgPoints(press.curl)}
        />
      ) : null}

      <polygon
        className="fill-[color-mix(in_srgb,var(--color-pink)_80%,var(--color-paper))] stroke-ink [stroke-width:1.2] [stroke-linejoin:round]"
        points={svgPoints(press.drums.p1)}
      />
      <polyline
        className="fill-none stroke-sheet [stroke-width:3] opacity-55 [stroke-linecap:round]"
        points={svgPoints(press.drums.p1Shine)}
      />

      {/* The live callouts' words and leaders, from the same anchors; 5px type on a phone, so from sm up only. */}
      <g className={`max-sm:hidden ${callouts ? "" : "hidden"}`}>
        {labels.map(({ at: [x, y], name, note }) =>
          COLUMN - x < 8 ? null : (
            <g key={name}>
              <circle className="fill-ink" cx={x} cy={y} r="2.5" />
              <path
                className="fill-none stroke-ink-soft"
                d={`M${x} ${y}H${COLUMN}`}
              />
              <text
                className="fill-ink-soft slug [font-size:11px]"
                x={COLUMN + 6}
                y={y + 4}
              >
                <tspan className="fill-ink font-semibold">{name}</tspan>
                <tspan x={COLUMN + 6} dy="14">
                  {note}
                </tspan>
              </text>
            </g>
          )
        )}
      </g>
    </svg>
  );
}
