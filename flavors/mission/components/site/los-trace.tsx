import { cn } from "@/flavors/mission/lib/utils";

/** The carrier's samples before the loss: a steady signal with a little noise. */
const SAMPLES = [
  0, 6, -4, 9, -7, 5, -9, 8, -3, 7, -8, 4, -6, 9, -5, 6, -2, 4, -3, 2, -1, 1,
];
const STEP = 9;
const MID = 28;
/** Where the lock is lost, in the drawing's units. */
const LOST = SAMPLES.length * STEP;

const TRACE =
  SAMPLES.map(
    (y, i) => `${i ? "L" : "M"}${(i * STEP).toFixed(0)} ${(MID - y).toFixed(0)}`
  ).join("") + `L${LOST} ${MID}L400 ${MID}`;

/**
 * The 404's figure on a phone, where the globe sits below the sections:
 * the downlink's trace, steady then losing lock and running flat, marked
 * LOS where it went. Drawn once on the server; with motion on the trace
 * draws in (CSS, once), with it off it is simply there.
 */
export function LosTrace({ className }: { className?: string }) {
  return (
    <figure data-print="hide" className={cn("m-0 grid gap-2", className)}>
      <svg
        viewBox="0 0 400 56"
        aria-hidden
        className="los-trace block h-auto w-full border-y border-rule"
      >
        {[14, 28, 42].map((y) => (
          <path
            key={y}
            d={`M0 ${y}H400`}
            className="stroke-rule"
            strokeWidth="1"
            strokeDasharray="2 4"
          />
        ))}
        <path
          d={TRACE}
          pathLength={100}
          fill="none"
          className="los-trace-line stroke-ink"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path d={`M${LOST} 6V50`} className="stroke-signal" strokeWidth="1.5" />
        <text x={LOST + 6} y="16" className="loop-tag fill-signal!">
          LOS
        </text>
      </svg>
      <figcaption className="label text-ink-soft">
        <b className="font-semibold text-ink">Fig. 0</b>&nbsp; Downlink: lock
        lost at this address
      </figcaption>
    </figure>
  );
}
