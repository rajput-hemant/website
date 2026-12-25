"use client";

import * as React from "react";
import { counterLine, letterLoad } from "@/flavors/benchlight/lib/letter-load";
import {
  lineReading,
  lineWords,
  loadHint,
  loadOf,
  loadReading,
  loadWords,
  needleAngle,
  spikeLine,
  type Line,
  type Load,
} from "@/flavors/benchlight/lib/panel";
import { cn, cssVars } from "@/flavors/benchlight/lib/utils";

import { bodyMax, bodyMin } from "@/components/semantic/ask/use-composer";

const zero = () => 0;
const off = (): Line => "off";

/** One moving-coil meter: an arc scale, a red zone, a needle and its lamp. */
function Meter({
  title,
  reading,
  mark,
  lamp,
  test,
  scale,
  ticks: at = Array.from({ length: 11 }, (_, i) => ({
    at: i / 10,
    major: i % 5 === 0,
  })),
  labels = [],
  state,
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
  /** Where the scale's ticks fall, 0 to 1. */
  ticks?: readonly { at: number; major: boolean }[];
  /** Figures printed over the arc, 0 to 1. */
  labels?: readonly { at: number; text: string }[];
  /** For the CSS: a state the needle and lamp show (the line's). */
  state?: string;
}) {
  const ticks = at.map((t) => ({ a: needleAngle(t.at), major: t.major }));
  return (
    <figure className="bn-meter" data-state={state}>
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
        {ticks.map((t, i) => (
          <line
            key={i}
            x1={100}
            y1={t.major ? 28 : 33}
            x2={100}
            y2={40}
            transform={`rotate(${t.a} 100 110)`}
            className="bn-meter-tick"
          />
        ))}
        {labels.map((l) => {
          const a = (needleAngle(l.at) * Math.PI) / 180;
          return (
            <text
              key={l.text}
              x={100 + Math.sin(a) * 96}
              y={110 - Math.cos(a) * 96}
              textAnchor="middle"
              className="bn-meter-scale"
            >
              {l.text}
            </text>
          );
        })}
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

const lampFor: Record<Load, "off" | "amber" | "on"> = {
  empty: "off",
  short: "amber",
  ready: "on",
  over: "amber",
};

/** The load scale's ticks and figures, at 0, 10, 20, 50, 100, 200, 500 and 1000 characters. */
const loadTicks = (max: number) =>
  [0, 10, 20, 50, 100, 200, 500, 1000]
    .filter((n) => n <= max)
    .map((n) => ({
      at: loadReading(n, max),
      major: n === 0 || n === 10 || n === 100 || n === 1000,
    }));

const lineLamp: Record<Line, "off" | "amber" | "on"> = {
  off: "off",
  sending: "on",
  held: "amber",
  up: "on",
};

/**
 * The counter's transformer: the order pad's power panel. Load reads the
 * letter as it is written, on a logarithmic scale, so the needle answers
 * from the first words; its lamp is amber while the letter is too short and
 * lit once it can be sent. Line is the pad's line to the counter: Send
 * throws it (the needle swings full scale while the letter goes), and the
 * site's answer sets where it holds: half scale with an amber lamp while
 * the letter waits to be read by hand, full scale once it is up. "Test the
 * lamps" swings both needles and lights both lamps, as a panel is proved
 * before a job. Under 64rem the panel comes up beside the pad, and a small
 * load meter rides in the pad's footer while typing. The needles settle in
 * CSS; nothing runs at rest, and with motion off they move at once.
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
  const line = React.useSyncExternalStore(
    counterLine.subscribe,
    counterLine.get,
    off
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
          reading={loadReading(length, bodyMax)}
          mark={loadReading(bodyMin, bodyMax)}
          lamp={lampFor[load]}
          test={test}
          scale={["0", String(bodyMax)]}
          ticks={loadTicks(bodyMax)}
          labels={
            bodyMax >= 100
              ? [{ at: loadReading(100, bodyMax), text: "100" }]
              : []
          }
        />
        <Meter
          title="Line"
          reading={lineReading[line]}
          lamp={lineLamp[line]}
          test={test}
          scale={["Off", "Up"]}
          ticks={[
            { at: 0, major: true },
            { at: 0.5, major: true },
            { at: 1, major: true },
          ]}
          labels={[{ at: 0.5, text: "Held" }]}
          state={line}
        />
      </div>
      <dl className="bn-panel-read">
        <div>
          <dt>Load</dt>
          <dd data-load={load}>
            <span className={cn(load === "ready" && "bn-panel-ok")}>
              {loadWords[load]}.
            </span>{" "}
            {loadHint(load, length, bodyMin, bodyMax)}
          </dd>
        </div>
        <div>
          <dt>Line</dt>
          <dd data-line={line} aria-live="polite">
            {lineWords[line]}.
          </dd>
        </div>
        <div>
          <dt>Spike</dt>
          <dd>
            {letters > 0
              ? `Newest ${letters}: ${spikeLine(answered, letters)}.`
              : `${spikeLine(answered, letters)}.`}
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
