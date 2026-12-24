"use client";

import * as React from "react";
import { letterLoad } from "@/flavors/benchlight/lib/letter-load";
import {
  loadOf,
  loadWords,
  needleAngle,
  spikeLine,
  type Load,
} from "@/flavors/benchlight/lib/panel";
import { cn, cssVars } from "@/flavors/benchlight/lib/utils";

import { ASK_PAGE_SIZE } from "@/lib/ask/pages/pagination";
import { bodyMax, bodyMin } from "@/components/semantic/ask/use-composer";

const zero = () => 0;

/** One moving-coil meter: an arc scale, a red zone, a needle and its lamp. */
function Meter({
  title,
  reading,
  mark,
  lamp,
  test,
  scale,
}: {
  title: string;
  /** 0 to 1. */
  reading: number;
  /** A tick in the signal colour, 0 to 1: the pad's least letter. */
  mark?: number | undefined;
  lamp: "off" | "amber" | "on";
  /** Bumped by the lamp test; each value sweeps the needle once. */
  test: number;
  scale: readonly [string, string];
}) {
  const ticks = Array.from({ length: 11 }, (_, i) => needleAngle(i / 10));
  return (
    <figure className="bn-meter">
      <svg aria-hidden viewBox="0 0 200 124" className="block h-auto w-full">
        <rect
          x={4}
          y={4}
          width={192}
          height={116}
          rx={10}
          className="bn-meter-face"
        />
        <path d="M46.4 65 A70 70 0 0 1 153.6 65" className="bn-meter-arc" />
        {ticks.map((a, i) => (
          <line
            key={i}
            x1={100}
            y1={i % 5 === 0 ? 28 : 33}
            x2={100}
            y2={40}
            transform={`rotate(${a} 100 110)`}
            className="bn-meter-tick"
          />
        ))}
        {mark !== undefined ? (
          <line
            x1={100}
            y1={24}
            x2={100}
            y2={42}
            transform={`rotate(${needleAngle(mark)} 100 110)`}
            className="bn-meter-mark"
          />
        ) : null}
        <text x={30} y={112} className="bn-meter-scale">
          {scale[0]}
        </text>
        <text x={170} y={112} textAnchor="end" className="bn-meter-scale">
          {scale[1]}
        </text>
        <g
          key={test}
          className="bn-needle"
          data-test={test > 0 ? "" : undefined}
          style={cssVars({ "--bn-a": `${needleAngle(reading)}deg` })}
        >
          <line x1={100} y1={110} x2={100} y2={30} />
        </g>
        <circle cx={100} cy={110} r={7} className="bn-meter-pivot" />
        <circle
          key={`lamp-${test}`}
          cx={176}
          cy={24}
          r={6}
          className="bn-meter-lamp"
          data-lamp={lamp}
          data-test={test > 0 ? "" : undefined}
        />
      </svg>
      <figcaption className="bn-meter-title">{title}</figcaption>
    </figure>
  );
}

const spikeLamp = (
  answered: number,
  letters: number
): "off" | "amber" | "on" => {
  if (letters <= 0) return "off";
  return answered === letters ? "on" : "amber";
};

const lampFor: Record<Load, "off" | "amber" | "on"> = {
  empty: "off",
  short: "amber",
  ready: "on",
  over: "amber",
};

/**
 * The counter's test panel: a transformer's front with two meters. Load
 * reads the letter on the order pad as it is written, against the pad's
 * least and most; its lamp is amber while the letter is too short and lit
 * once it can be sent. Spike reads how many of the newest letters have an
 * answer. "Test the lamps" swings both needles to full scale and back, as
 * a panel is proved before a job. The needles settle in CSS; nothing runs
 * at rest, and with motion off they move at once.
 */
export function TestPanel({
  answered,
  letters,
}: {
  answered: number;
  letters: number;
}) {
  const length = React.useSyncExternalStore(
    letterLoad.subscribe,
    letterLoad.get,
    zero
  );
  const [test, setTest] = React.useState(0);
  const load = loadOf(length, bodyMin, bodyMax);
  return (
    <section
      aria-labelledby="panel-heading"
      data-print="hide"
      data-test-panel
      className="bn-panel"
    >
      <h2 id="panel-heading" className="bn-panel-head">
        <span>Test panel</span>
        <span aria-hidden className="bn-panel-plate">
          Counter
        </span>
      </h2>
      <div className="grid grid-cols-2 gap-3">
        <Meter
          title="Load"
          reading={length / bodyMax}
          mark={bodyMin / bodyMax}
          lamp={lampFor[load]}
          test={test}
          scale={["0", String(bodyMax)]}
        />
        <Meter
          title="Spike"
          reading={letters > 0 ? answered / letters : 0}
          lamp={spikeLamp(answered, letters)}
          test={test}
          scale={["0", String(letters > 0 ? letters : ASK_PAGE_SIZE)]}
        />
      </div>
      <dl className="bn-panel-read">
        <div>
          <dt>Load</dt>
          <dd data-load={load}>
            {length} of {bodyMax} characters.{" "}
            <span className={cn(load === "ready" && "bn-panel-ok")}>
              {loadWords[load]}
            </span>
          </dd>
        </div>
        <div>
          <dt>Spike</dt>
          <dd>
            {letters > 0
              ? `Newest ${letters}: ${spikeLine(answered, letters)}`
              : spikeLine(answered, letters)}
          </dd>
        </div>
      </dl>
      <button
        type="button"
        data-voice="strike"
        onClick={() => setTest((n) => n + 1)}
        className="bn-panel-test press"
      >
        Test the lamps
      </button>
    </section>
  );
}
