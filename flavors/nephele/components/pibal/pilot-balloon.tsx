import * as React from "react";
import { requestLabel } from "@/flavors/nephele/components/ask/labels";
import { HourNote } from "@/flavors/nephele/components/site/hour-note";
import { UNREAD_CLOCK } from "@/flavors/nephele/lib/hour";
import {
  ascentsOf,
  balloonR,
  MAX_READINGS,
  pathOf,
  PB_C,
  PB_R,
  PB_SIZE,
  polar,
  ringBearing,
  sightOf,
  soundingAscents,
  soundingsOf,
  stepFor,
  type Ascent,
} from "@/flavors/nephele/lib/pibal";
import { cssVars } from "@/flavors/nephele/lib/utils";

import { askFieldLimits } from "@/lib/ask/fields";
import { askEntryHref } from "@/lib/ask/format";
import type { Question, Update } from "@/lib/data/types";
import { formatTimestamp } from "@/lib/format";

const readingsLabel = (n: number) =>
  n === 1 ? "one reading" : `${n} readings`;

const entriesLabel = (n: number) => (n === 1 ? "one entry" : `${n} entries`);

/** One ascent on the board, with how it is named under the board and in the list. */
type Plot = {
  key: string;
  ascent: Ascent;
  /** The figure at the track's end. */
  mark: string;
  name: string;
  href: string;
  detail: string;
  /** The letter's thread, so its row in the feed is marked when sighted. */
  thread?: string;
};

/**
 * The pilot balloon: the plotting board a pibal observer kept, seen from
 * above, the station at its centre. Each letter received is an ascent
 * already made, plotted as its track (a reading for the letter, one for
 * each answer). Until a letter has gone up, the board carries the
 * station's own soundings instead: each year of its log an ascent, a
 * reading per entry, drawn fainter and named as the log's; with neither,
 * it says plainly that nothing has gone up. The theodolite is laid on the
 * newest; the slider, a tap or a draw round the board lays it on another,
 * named under the board. The sun (or the moon) stands on the rim at the
 * station's hour and the board's corner carries the clock it was read at.
 * At the station the balloon for the letter being written fills as it
 * grows; when the letter is sent it is let go and its track is plotted
 * with the rest.
 */
export function PilotBalloon({
  letters,
  startNumber,
  log = [],
}: {
  letters: readonly Question[];
  startNumber: number;
  /** The station's log, newest first: its soundings while no letter is kept. */
  log?: readonly Update[];
}) {
  const fromLog = letters.length === 0;
  const soundings = fromLog ? soundingsOf(log) : [];
  const plotted = fromLog ? soundingAscents(soundings) : ascentsOf(letters);
  const plots: Plot[] = fromLog
    ? soundings.flatMap((s, i): Plot[] => {
        const ascent = plotted.ascents[i];
        if (!ascent) return [];
        return [
          {
            key: `log-${s.year}`,
            ascent,
            mark: s.year,
            name: `The log, ${s.year}`,
            href: `/now#log-${s.year}`,
            detail: `${entriesLabel(s.entries)} in the station\u2019s log, ${
              ascent.readings === s.entries
                ? s.entries === 1
                  ? "one reading"
                  : "a reading each"
                : `${readingsLabel(ascent.readings)} plotted`
            }`,
          },
        ];
      })
    : letters.flatMap((letter, i): Plot[] => {
        const ascent = plotted.ascents[i];
        if (!ascent) return [];
        return [
          {
            key: letter.id,
            ascent,
            mark: String(startNumber - i),
            name: requestLabel(startNumber - i),
            href: askEntryHref(letter.slug),
            detail: `${readingsLabel(ascent.readings)}, received ${formatTimestamp(letter.submittedAt)}`,
            thread: letter.id,
          },
        ];
      });
  // An empty board keeps the scale for the longest ascent, so the letter
  // being written has room to climb on it.
  const step = plots.length > 0 ? plotted.step : stepFor(MAX_READINGS);
  const sights = plots.map((p) => sightOf(p.ascent));
  // A ring a reading out, as far as the board's scale reaches.
  const reach = Math.floor((PB_R - 8) / step);
  const rings = Array.from({ length: reach }, (_, i) => i + 1)
    .filter((k) => reach <= 4 || k % 2 === 0)
    .map((k) => ({ k, r: step * k }));
  const numbered = ringBearing(plots.map((plot) => plot.ascent));
  const first = plots[0];
  const { min, max } = askFieldLimits.body;
  const sun = polar(0, PB_R - 36);

  return (
    <section
      aria-labelledby="pb-heading"
      className="nf-pb"
      data-pibal
      data-from-log={fromLog && plots.length > 0 ? "" : undefined}
      data-min={min}
      data-max={max}
      data-sights={sights.map((s) => s.toFixed(1)).join(",")}
      data-step={step.toFixed(2)}
      data-draft={`draft-${startNumber + 1}`}
      style={cssVars({ "--az": `${(sights[0] ?? 0).toFixed(1)}deg` })}
    >
      <h2 id="pb-heading" className="label">
        The pilot balloon
      </h2>
      <div className="nf-pb-board" data-pb-surface>
        <svg
          aria-hidden
          focusable="false"
          viewBox={`0 0 ${PB_SIZE} ${PB_SIZE}`}
          className="nf-pb-svg"
          data-pb-svg
        >
          <circle cx={PB_C} cy={PB_C} r={PB_R + 18} className="nf-pb-disc" />
          {/* The light at the station's hour, on the rim where it stands. */}
          <g className="nf-pb-sun" data-pb-sun>
            <path
              d={`M${PB_C} ${PB_C}L${sun.x} ${sun.y + 9}`}
              className="nf-pb-sunline"
            />
            <g className="nf-pb-sun-rays">
              {Array.from({ length: 8 }, (_, k) => {
                const a = (k * Math.PI) / 4;
                return (
                  <path
                    key={k}
                    d={`M${(sun.x + Math.sin(a) * 9).toFixed(1)} ${(sun.y - Math.cos(a) * 9).toFixed(1)}L${(sun.x + Math.sin(a) * 13).toFixed(1)} ${(sun.y - Math.cos(a) * 13).toFixed(1)}`}
                  />
                );
              })}
            </g>
            <circle cx={sun.x} cy={sun.y} r="6" className="nf-pb-sun-disc" />
          </g>
          {rings.map(({ k, r }) => (
            <g key={k}>
              <circle
                cx={PB_C}
                cy={PB_C}
                r={r.toFixed(1)}
                className="nf-pb-ring"
              />
              <text
                x={polar(numbered, r + 7).x}
                y={polar(numbered, r + 7).y + 3}
                textAnchor="middle"
                className="nf-pb-min"
              >
                {k}
              </text>
            </g>
          ))}
          {Array.from({ length: 36 }, (_, k) => {
            const b = k * 10;
            const a = polar(b, PB_R + (b % 30 === 0 ? 2 : 8));
            const z = polar(b, PB_R + 14);
            return (
              <path
                key={b}
                d={`M${a.x} ${a.y}L${z.x} ${z.y}`}
                className={
                  b % 90 === 0 ? "nf-pb-tick nf-pb-cardinal" : "nf-pb-tick"
                }
              />
            );
          })}
          {[
            [0, "N"],
            [90, "E"],
            [180, "S"],
            [270, "W"],
          ].map(([b, name]) => {
            const p = polar(Number(b), PB_R - 12);
            return (
              <text
                key={name}
                x={p.x}
                y={p.y + 4}
                textAnchor="middle"
                className="nf-pb-point"
              >
                {name}
              </text>
            );
          })}
          <path
            d={`M${PB_C - PB_R} ${PB_C}H${PB_C + PB_R}M${PB_C} ${PB_C - PB_R}V${PB_C + PB_R}`}
            className="nf-pb-cross"
          />

          {plots.map(({ key, ascent, mark }, i) => {
            const end = ascent.points[ascent.points.length - 1];
            return (
              <g
                key={key}
                className={fromLog ? "nf-pb-track nf-pb-log" : "nf-pb-track"}
                data-pb-track={i}
                data-current={i === 0 ? "" : undefined}
              >
                <path d={pathOf(ascent.points)} className="nf-pb-line" />
                {ascent.points.map((p, k) => (
                  <circle
                    key={k}
                    cx={p.x}
                    cy={p.y}
                    r="2.6"
                    className="nf-pb-reading"
                  />
                ))}
                {end ? (
                  <text
                    x={end.x + (end.x >= PB_C ? 7 : -7)}
                    y={end.y + 4}
                    textAnchor={end.x >= PB_C ? "start" : "end"}
                    className="nf-pb-no"
                  >
                    {mark}
                  </text>
                ) : null}
              </g>
            );
          })}
          <g data-pb-mine />
          {/* The letter being written, plotted as it goes: a reading a sentence. */}
          <g className="nf-pb-track nf-pb-draft" data-pb-draft>
            <path className="nf-pb-line" data-pb-draft-line d="" />
            <text className="nf-pb-no" data-pb-draft-no>
              Yours
            </text>
          </g>

          {/* The theodolite at the station, laid on a bearing. */}
          <g className="nf-pb-sight">
            <path
              d={`M${PB_C} ${PB_C - 10}V${PB_C - PB_R - 6}`}
              className="nf-pb-sightline"
            />
            <rect
              x={PB_C - 3}
              y={PB_C - 22}
              width="6"
              height="16"
              rx="1.5"
              className="nf-pb-scope"
            />
          </g>
          <circle
            cx={PB_C}
            cy={PB_C}
            r={balloonR(0)}
            className="nf-pb-balloon"
            data-pb-balloon
          />
          <path
            d={`M${PB_C} ${PB_C - 5}L${PB_C + 4.5} ${PB_C + 3}H${PB_C - 4.5}Z`}
            className="nf-pb-station"
          />
          {plots.length === 0 ? (
            <text
              x={PB_C}
              y={PB_C + 46}
              textAnchor="middle"
              className="nf-pb-empty"
            >
              No ascents yet
            </text>
          ) : null}
          {/* The clock the board was read at, in its corner. */}
          <text
            x={PB_SIZE - 2}
            y={PB_SIZE - 4}
            textAnchor="end"
            className="nf-pb-clock"
            data-hour-clock
          >
            {UNREAD_CLOCK}
          </text>
        </svg>
      </div>

      {fromLog ? (
        <p className="text-sm text-soft" data-pb-log-note>
          {plots.length > 0
            ? "No letters have gone up yet, so the board carries the station\u2019s own soundings: each year of its log an ascent, a reading for every entry. The first letter sent is plotted over them."
            : "Nothing has gone up yet: no letters, and no log entries to plot."}
        </p>
      ) : null}

      {first ? (
        <div className="nf-pb-sighting">
          <label className="nf-pb-range">
            <span className="label">
              {fromLog
                ? "Sight the theodolite on a sounding"
                : "Sight the theodolite on a letter"}
            </span>
            <input
              type="range"
              min={0}
              max={plots.length - 1}
              step={1}
              defaultValue={0}
              aria-valuetext={`${first.name}, ${first.detail}`}
              data-pb-range
            />
          </label>
          <ul aria-live="polite" className="nf-pb-letters">
            {plots.map((plot, i) => (
              <li
                key={plot.key}
                data-pb-letter={i}
                data-thread={plot.thread}
                hidden={i !== 0}
              >
                <a href={plot.href}>{plot.name}</a>
                <span className="text-sm text-soft">{plot.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="nf-pb-lift">
        <p className="label">Free lift</p>
        <span aria-hidden className="nf-pb-meter">
          <span className="nf-pb-meter-fill" data-pb-fill />
          <span
            className="nf-pb-meter-min"
            style={cssVars({ "--at": String(min / max) })}
          />
        </span>
        <p className="text-sm text-soft" data-pb-gauge>
          The balloon is empty. Write a letter to fill it; each sentence plots a
          reading of its ascent on the board, and it may go at {min} characters.
        </p>
        <p className="text-sm" data-pb-status hidden />
        <p className="text-sm text-soft">
          <HourNote lead="The board at the station’s hour:" />
        </p>
      </div>
    </section>
  );
}
