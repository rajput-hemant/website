import { clays, glazes, type GlazeId } from "@/flavors/kiln/lib/vessel/glaze";

/**
 * A glaze test tile as potters fire them: an upright slab with a little
 * ledge at the foot, dipped to two thirds so the glaze breaks thin over the
 * edge, pools on the ledge and runs in a drip or two. Drawn from the
 * glaze's own colours; `seed` places the drips.
 */
export function TestTileArt({
  glaze,
  seed,
  className,
}: {
  glaze: GlazeId;
  seed: number;
  className?: string;
}) {
  const g = glazes[glaze];
  const clay = clays.stoneware.fired;
  const id = `tile-${glaze}-${seed}`;
  const drip = 6 + (seed % 5) * 1.6;
  const drip2 = 26 + ((seed >> 3) % 4) * 1.5;
  return (
    <svg
      viewBox="0 0 48 64"
      aria-hidden
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient id={`${id}-g`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={g.thin} />
          <stop offset="0.35" stopColor={g.base} />
          <stop offset="1" stopColor={g.pool} />
        </linearGradient>
        <linearGradient id={`${id}-s`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.16" />
          <stop offset="0.3" stopColor="#fff" stopOpacity={0.1 * g.gloss} />
          <stop offset="0.38" stopColor="#fff" stopOpacity={0.35 * g.gloss} />
          <stop offset="0.46" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      {/* The slab and its ledge, bare clay. */}
      <path
        d="M8 4 h30 a2 2 0 0 1 2 2 v46 h4 a2 2 0 0 1 2 2 v6 H4 v-6 a2 2 0 0 1 2-2 h0 V6 a2 2 0 0 1 2-2 z"
        fill={clay}
      />
      {/* Dipped: top two thirds, with a drip or two. */}
      <g fill={`url(#${id}-g)`}>
        <path d="M6 6 a2 2 0 0 1 2 -2 h30 a2 2 0 0 1 2 2 V40 Q 30 42.5 23 40.6 T 6 40.4 Z" />
        <rect x="12" y="38" width="3.4" height={drip} rx="1.7" />
        <rect x="29" y="38" width="3" height={drip2 - 22} rx="1.5" />
      </g>
      {/* The ledge's pool. */}
      <path
        d="M6 52 h38 v1.6 c-6 1.2 -14 0.4 -20 1 c-7 0.6 -12 -0.6 -18 0 z"
        fill={g.pool}
        opacity="0.85"
      />
      <path
        d="M8 4 h30 a2 2 0 0 1 2 2 v46 H6 V6 a2 2 0 0 1 2-2 z"
        fill={`url(#${id}-s)`}
      />
      {/* A hole to hang it by. */}
      <circle
        cx="23"
        cy="11"
        r="2.2"
        style={{ fill: "var(--color-wall)" }}
        stroke="#000"
        strokeOpacity="0.2"
        strokeWidth="0.6"
      />
    </svg>
  );
}
