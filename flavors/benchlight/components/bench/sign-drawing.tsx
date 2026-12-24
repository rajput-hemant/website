import type { Sign } from "@/flavors/benchlight/lib/neon/sign";
import { drawingOf } from "@/flavors/benchlight/lib/neon/svg";
import { cn } from "@/flavors/benchlight/lib/utils";

/**
 * A sign drawn: the same geometry the live bench bends. Three layers, all
 * from one set of paths (defined once, used by reference):
 *
 * - the pattern beneath, the tube's centre line in charcoal, a back-bend
 *   dashed where it runs behind (`.bn-pattern`);
 * - the tube cold (`.bn-cold`): clear, milky or tinted glass with its walls,
 *   its far side in shade and a lit edge (on the wall both turn with the
 *   reader's torch);
 * - the tube lit (`.bn-hot`): a blurred halo, the glass envelope round the
 *   glowing column, the column's shaded side, its hot core and a glint
 *   on the near wall.
 *
 * The painted back-bends are drawn as a draughtsman draws what lies behind:
 * a light, narrow line (`.bn-blockout`), so a small drawing reads as its
 * letters, not as its paint. The bench draws them at full weight.
 *
 * Which of cold and lit shows is the CSS's (`--bn-lit`): the theme, the
 * page's pointing and the switch. It is decorative: the caption beside it
 * says what it is.
 */
export function SignDrawing({
  sign,
  uid,
  item,
  focused = false,
  className,
}: {
  sign: Sign;
  /** Unique on the page: the drawing's paths are named from it. */
  uid: string;
  /** The scene item it answers to, when it is a mark on a stage. */
  item?: string;
  focused?: boolean;
  className?: string | undefined;
}) {
  const d = drawingOf(sign, 0.55);
  const viewBox = d.viewBox;
  const [vx = 0, vy = 0, vw = 0, vh = 0] = viewBox.split(" ").map(Number);
  const t = d.tube;
  const id = (i: number, part: string) => `${uid}-${i}-${part}`;
  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
      focusable="false"
      data-scene-item={item}
      data-focus={focused ? "" : undefined}
      className={cn("bn-sign", className)}
    >
      <defs>
        {/* In the drawing's own units: a thin swash's box would clip its glow. */}
        <filter
          id={id(0, "glow")}
          filterUnits="userSpaceOnUse"
          x={vx}
          y={vy}
          width={vw}
          height={vh}
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation={t * 1.15} />
        </filter>
        {/* An electrode's boot: a round cap lit from the upper left. */}
        <radialGradient id={id(0, "cap")} cx="0.36" cy="0.3" r="0.78">
          <stop offset="0" className="bn-cap-hi" />
          <stop offset="0.55" className="bn-cap-mid" />
          <stop offset="1" className="bn-cap-lo" />
        </radialGradient>
        {d.units.map((u, i) => (
          <g key={i}>
            <path id={id(i, "l")} d={u.lit} />
            {u.back ? <path id={id(i, "b")} d={u.back} /> : null}
          </g>
        ))}
      </defs>
      <g
        className="bn-pattern"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={Math.max(1.4, t * 0.1)}
      >
        {d.units.map((u, i) => (
          <g key={i}>
            <use href={`#${id(i, "l")}`} />
            {u.back ? (
              <use
                href={`#${id(i, "b")}`}
                strokeDasharray={`${t * 0.5} ${t * 0.45}`}
              />
            ) : null}
          </g>
        ))}
      </g>
      <g
        className="bn-cold"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {d.units.map((u, i) => (
          <g key={i}>
            {u.back ? (
              <use
                href={`#${id(i, "b")}`}
                className="bn-blockout"
                strokeWidth={t * 0.34}
              />
            ) : null}
            <use
              href={`#${id(i, "l")}`}
              className="bn-glass-wall"
              strokeWidth={t}
            />
            <use
              href={`#${id(i, "l")}`}
              stroke={u.fill.cold}
              strokeWidth={t * 0.7}
            />
            {/* The tube's round: its far side in shade, its near side lit. */}
            <use
              href={`#${id(i, "l")}`}
              className="bn-tube-shade"
              stroke="#000000"
              strokeOpacity={0.3}
              strokeWidth={t * 0.24}
              transform={`translate(${t * 0.15} ${t * 0.17})`}
            />
            <use
              href={`#${id(i, "l")}`}
              className="bn-tube-edge"
              stroke="#ffffff"
              strokeOpacity={0.85}
              strokeWidth={t * 0.16}
              transform={`translate(${-t * 0.14} ${-t * 0.16})`}
            />
          </g>
        ))}
      </g>
      <g
        className="bn-hot"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {d.units.map((u, i) => (
          <g key={i}>
            {u.back ? (
              <use
                href={`#${id(i, "b")}`}
                className="bn-blockout"
                strokeWidth={t * 0.34}
              />
            ) : null}
            <use
              href={`#${id(i, "l")}`}
              stroke={u.fill.lit}
              strokeOpacity={0.75}
              strokeWidth={t * 2.4}
              filter={`url(#${id(0, "glow")})`}
            />
            {/*
              Lit glass is still glass: the envelope a little wider than
              the glowing column, the column's far side in shade, the hot
              core, and a glint on the near wall. Shade and glint turn
              with the reader's torch on the wall, as the cold tube does.
            */}
            <use
              href={`#${id(i, "l")}`}
              className="bn-envelope"
              stroke={u.fill.cold}
              strokeOpacity={0.3}
              strokeWidth={t * 1.2}
            />
            <use
              href={`#${id(i, "l")}`}
              stroke={u.fill.lit}
              strokeWidth={t * 0.9}
            />
            <use
              href={`#${id(i, "l")}`}
              className="bn-tube-shade"
              stroke="#000000"
              strokeOpacity={0.16}
              strokeWidth={t * 0.22}
              transform={`translate(${t * 0.2} ${t * 0.22})`}
            />
            <use
              href={`#${id(i, "l")}`}
              stroke={u.fill.core}
              strokeWidth={t * 0.42}
            />
            <use
              href={`#${id(i, "l")}`}
              className="bn-tube-edge"
              stroke="#ffffff"
              strokeOpacity={0.5}
              strokeWidth={t * 0.09}
              transform={`translate(${-t * 0.2} ${-t * 0.22})`}
            />
          </g>
        ))}
      </g>
      <g className="bn-electrodes">
        {d.units.flatMap((u, i) =>
          u.electrodes.map((e, k) => (
            // Where the tube turns back through the wall into its housing:
            // a rubber boot a little wider than the glass, its shadow on
            // the wall, its round lit from the upper left, and the
            // electrode's end in it, which sparks as the sign strikes.
            <g key={`${i}-${k}`}>
              <circle
                cx={e.x + t * 0.14}
                cy={e.y + t * 0.18}
                r={t * 0.6}
                className="bn-electrode-shadow"
              />
              <circle
                cx={e.x}
                cy={e.y}
                r={t * 0.56}
                fill={`url(#${id(0, "cap")})`}
                className="bn-electrode"
              />
              <circle
                cx={e.x - t * 0.05}
                cy={e.y - t * 0.06}
                r={t * 0.26}
                className="bn-electrode-cap"
              />
              <circle
                cx={e.x - t * 0.05}
                cy={e.y - t * 0.06}
                r={t * 0.26}
                className="bn-electrode-rim"
                strokeWidth={Math.max(0.8, t * 0.05)}
              />
            </g>
          ))
        )}
      </g>
    </svg>
  );
}
