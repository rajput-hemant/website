import { cn } from "@/flavors/calibre/lib/utils";

/**
 * The balance wheel, flat: a rim on three arms and its hairspring, swinging
 * in stepped beats for a few seconds after the page arrives, and again while
 * the pointer rests on it, then still. With motion off it never swings.
 * Decorative.
 */
export function BalanceWheel({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("balance-2d", className)}>
      <svg viewBox="0 0 100 100" focusable="false" className="block size-full">
        <circle
          cx="50"
          cy="50"
          r="47"
          className="fill-raise stroke-line-strong"
          strokeWidth="0.8"
        />
        <g className="balance-2d-spring">
          <path
            d="M50 50 m0 -4 a4 4 0 1 1 -0.1 0 m0 -4 a8 8 0 1 1 -0.1 0 m0 -4 a12 12 0 1 1 -0.1 0 m0 -4 a16 16 0 1 1 -0.1 0"
            fill="none"
            className="stroke-steel"
            strokeWidth="0.7"
          />
        </g>
        <g className="balance-2d-rim">
          <circle
            cx="50"
            cy="50"
            r="34"
            fill="none"
            className="stroke-gold-ink"
            strokeWidth="4"
          />
          {[0, 120, 240].map((a) => (
            <line
              key={a}
              x1="50"
              y1="50"
              x2={50 + Math.sin((a * Math.PI) / 180) * 34}
              y2={50 - Math.cos((a * Math.PI) / 180) * 34}
              className="stroke-gold-ink"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          ))}
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return (
              <circle
                key={i}
                cx={50 + Math.sin(a) * 34}
                cy={50 - Math.cos(a) * 34}
                r="1.6"
                className="fill-gold-ink"
              />
            );
          })}
          <circle cx="50" cy="50" r="4.5" className="fill-scene-ruby" />
        </g>
      </svg>
    </div>
  );
}
