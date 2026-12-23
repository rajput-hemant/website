/**
 * A cone pack: three witness cones set in a pad of clay, as a potter reads
 * a firing through the spy hole. Each bends as the heat works on it: 0
 * standing, 1 bent over until its tip touches the pad. `bends` is guide,
 * firing and guard, left to right.
 */
export function ConePack({
  bends,
  className,
}: {
  bends: readonly [number, number, number];
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 96 72"
      aria-hidden
      focusable="false"
      className={className}
    >
      <path
        d="M6 62 q4 -6 14 -6 h56 q10 0 14 6 v4 H6 z"
        className="fill-shelf-edge"
      />
      {bends.map((bend, i) => (
        <Cone key={i} x={24 + i * 24} bend={bend} />
      ))}
    </svg>
  );
}

/** One cone, 44 units tall, bending to the right about a third of the way up. */
function Cone({ x, bend }: { x: number; bend: number }) {
  const b = Math.min(1, Math.max(0, bend));
  const angle = b * 96;
  const base = 58;
  const knee = base - 16;
  return (
    <g>
      {/* The foot, set at a slight lean as cones are. */}
      <path
        d={`M ${x - 6} ${base} L ${x - 4.2} ${knee} L ${x + 4.2} ${knee} L ${x + 6} ${base} Z`}
        className="cone-body"
      />
      {/* The upper part, rotated about the knee. */}
      <path
        d={`M ${x - 4.2} ${knee} L ${x - 0.6} ${knee - 28} L ${x + 0.6} ${knee - 28} L ${x + 4.2} ${knee} Z`}
        className="cone-body"
        transform={`rotate(${angle.toFixed(1)} ${x + 4.2} ${knee})`}
      />
    </g>
  );
}

/**
 * How far each cone has bent for a firing `months` long: a firing that is
 * over has its guide and firing cone down and its guard leaning; one still
 * in the kiln bends with the months (fully at two years).
 */
export function bendsFor(
  months: number,
  done: boolean
): [number, number, number] {
  if (done) return [1, 1, 0.3];
  const k = Math.max(0, months) / 24;
  return [Math.min(1, k * 2), Math.min(0.85, k), 0];
}
