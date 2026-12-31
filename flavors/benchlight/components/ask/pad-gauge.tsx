import { needleAngle } from "@/flavors/benchlight/lib/panel";
import { cssVars } from "@/flavors/benchlight/lib/utils";

/**
 * The test panel's meter in small, for the order pad under 64rem, where
 * the panel is out of view while a letter is written. One meter with two
 * jobs, as a panel meter on a selector switch: it reads the letter's load
 * while it is typed, and the line once Send throws it (the needle to full
 * scale and the lamp lit while the letter goes). `swing` starts the needle
 * from full scale when it first shows, so the meter that comes up under
 * the folded pad drops from the throw to where the line holds. The needle
 * settles in CSS; nothing runs at rest. Decorative: the pad's count, the
 * button and the sent line say all of it in words.
 */
export function PadGauge({
  reading,
  lamp,
  job,
  swing = false,
}: {
  /** 0 to 1. */
  reading: number;
  lamp: "off" | "amber" | "on";
  job: "load" | "line";
  swing?: boolean;
}) {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 44 26"
      className="bn-pad-gauge"
      data-job={job}
      data-swing={swing ? "" : undefined}
    >
      <path d="M7 21 A15 15 0 0 1 35 21" />
      {job === "line" ? (
        <g className="bn-pad-gauge-ticks">
          <line x1={21} y1={4} x2={21} y2={7} />
          <line x1={8} y1={10.1} x2={10.3} y2={12} />
          <line x1={34} y1={10.1} x2={31.7} y2={12} />
        </g>
      ) : null}
      <line
        x1={21}
        y1={22}
        x2={21}
        y2={8}
        className="bn-pad-needle"
        style={cssVars({ "--bn-a": `${needleAngle(reading).toFixed(1)}deg` })}
      />
      <circle
        cx={40}
        cy={4.5}
        r={2.6}
        className="bn-pad-lamp"
        data-lamp={lamp}
      />
    </svg>
  );
}
