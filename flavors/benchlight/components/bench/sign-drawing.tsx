import { sheetOf } from "@/flavors/benchlight/lib/neon/pattern";
import type { Sign } from "@/flavors/benchlight/lib/neon/sign";
import { drawingOf, UNIT } from "@/flavors/benchlight/lib/neon/svg";
import { cn } from "@/flavors/benchlight/lib/utils";

/** Paint (blockout) on glass, in either light: a satin black. */
const PAINT = "#16171a";

/**
 * A sign drawn: the same geometry the live bench bends. Three layers, all
 * from one set of paths (defined once, used by reference):
 *
 * - the pattern beneath, the tube's centre line in charcoal, a back-bend
 *   dashed where it runs behind (`.bn-pattern`);
 * - the tube cold (`.bn-cold`): clear, milky or tinted glass with its walls
 *   and a highlight, the back-bends painted out;
 * - the tube lit (`.bn-hot`): a blurred halo, the gas's colour and its hot
 *   core, the back-bends dark.
 *
 * Which of cold and lit shows is the CSS's (`--bn-lit`): the theme, the
 * page's pointing and the switch. It is decorative: the caption beside it
 * says what it is.
 */
export function SignDrawing({
  sign,
  uid,
  paper = false,
  item,
  focused = false,
  className,
}: {
  sign: Sign;
  /** Unique on the page: the drawing's paths are named from it. */
  uid: string;
  /**
   * Lay the sign on its pattern's paper, framed as the live bench frames
   * it (the same margins), with the guide lines across the sheet.
   */
  paper?: boolean;
  /** The scene item it answers to, when it is a mark on a stage. */
  item?: string;
  focused?: boolean;
  className?: string | undefined;
}) {
  const d = drawingOf(sign, 0.55);
  let viewBox = d.viewBox;
  if (paper) {
    const s = sheetOf(sign);
    viewBox = [
      Math.round(s.x0 * UNIT),
      Math.round(-s.y1 * UNIT),
      Math.round((s.x1 - s.x0) * UNIT),
      Math.round((s.y1 - s.y0) * UNIT),
    ].join(" ");
  }
  const [vx = 0, vy = 0, vw = 0, vh = 0] = viewBox.split(" ").map(Number);
  const t = d.tube;
  const id = (i: number, part: string) => `${uid}-${i}-${part}`;
  const scale = sign.monogram ? 1.5 : 1;
  const guides = paper
    ? sign.legend.flatMap((_, i) =>
        [0, 1].map((y) => Math.round(-(-i * 2.5 + y) * scale * UNIT))
      )
    : [];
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
        {d.units.map((u, i) => (
          <g key={i}>
            <path id={id(i, "l")} d={u.lit} />
            {u.back ? <path id={id(i, "b")} d={u.back} /> : null}
          </g>
        ))}
      </defs>
      {guides.length > 0 ? (
        <g className="bn-guides" fill="none" strokeWidth={1.2}>
          {guides.map((y, i) => (
            <line key={i} x1="-100000" x2="100000" y1={y} y2={y} />
          ))}
        </g>
      ) : null}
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
                stroke={PAINT}
                strokeWidth={t * 0.86}
                opacity={0.62}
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
            <use
              href={`#${id(i, "l")}`}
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
                stroke={PAINT}
                strokeWidth={t * 0.92}
              />
            ) : null}
            <use
              href={`#${id(i, "l")}`}
              stroke={u.fill.lit}
              strokeOpacity={0.75}
              strokeWidth={t * 2.4}
              filter={`url(#${id(0, "glow")})`}
            />
            <use href={`#${id(i, "l")}`} stroke={u.fill.lit} strokeWidth={t} />
            <use
              href={`#${id(i, "l")}`}
              stroke={u.fill.core}
              strokeWidth={t * 0.42}
            />
          </g>
        ))}
      </g>
      <g className="bn-electrodes">
        {d.units.flatMap((u, i) =>
          u.electrodes.map((e, k) => (
            <g key={`${i}-${k}`}>
              <circle cx={e.x} cy={e.y} r={t * 0.95} fill={PAINT} />
              <circle
                cx={e.x}
                cy={e.y}
                r={t * 0.5}
                className="bn-electrode-cap"
              />
            </g>
          ))
        )}
      </g>
    </svg>
  );
}
