"use client";

import * as React from "react";
import { elapsed, monthLabel, nowAt } from "@/flavors/mission/lib/flight";
import { yearOf } from "@/flavors/mission/lib/scene/satellites";
import { setScrub } from "@/flavors/mission/lib/scrub";
import { useToday } from "@/flavors/mission/lib/today";

import { clearHovered, sceneStore, setHovered } from "@/lib/scene/store";

/** How long Play takes to fly the whole manifest, in ms. */
const PLAY_MS = 10_000;
/** Reduced motion: Play steps a year at a time, this far apart. */
const STEP_MS = 900;

export type Launch = { year: number; codes: string[] };

/**
 * The mission clock: the MET as a drag bar across the foot of the
 * manifest. Scrubbing it back turns the globe to that date: missions not yet
 * launched leave orbit (and their rows dim, "awaiting launch"), and the
 * career's orbits light as they were then. Play flies the whole manifest in
 * ten seconds. A native range input is the control; the bar is its track.
 * It also ties the rows to Fig. 1: pointing at or focusing a row lights its
 * satellite, and a satellite under the pointer lights its row.
 */
export function MissionClock({
  t0,
  start,
  planned,
  launches,
  total,
}: {
  /** T-0 as a month index. */
  t0: number;
  /** The first launch, in months from T-0 (January of its year). */
  start: number;
  /** Today in months from T-0, at the build. */
  planned: number;
  launches: Launch[];
  total: number;
}) {
  const today = useToday();
  const end = Math.floor(today ? nowAt(t0, today) : planned);
  const [value, setValue] = React.useState<number | null>(null);
  const [playing, setPlaying] = React.useState(false);
  const t = value ?? end;
  const year = yearOf(t0, t);
  const flown = launches
    .filter((l) => l.year <= year)
    .reduce((n, l) => n + l.codes.length, 0);
  const span = Math.max(1, end - start);
  const at = (m: number) => ((m - start) / span) * 100;

  // The rows: dim the ones not launched yet at the clock's date.
  React.useEffect(() => {
    const rows = document.querySelectorAll<HTMLElement>("[data-project]");
    for (const row of rows) {
      const launched = Number(row.dataset.year);
      const future = value !== null && launched > year;
      row.toggleAttribute("data-future", future);
    }
    setScrub(value);
  }, [value, year]);

  // Rows and satellites light each other through the scene store.
  React.useEffect(() => {
    const list = document.querySelector("[data-project-list]");
    if (!list) return;
    const idOf = (target: EventTarget | null) => {
      const row =
        target instanceof Element
          ? target.closest<HTMLElement>("[data-project]")
          : null;
      return row?.dataset.slug ? `mission:${row.dataset.slug}` : null;
    };
    const over = (e: Event) => {
      const id = idOf(e.target);
      if (id) setHovered(id);
    };
    const out = (e: Event) => {
      const id = idOf(e.target);
      if (id) clearHovered(id);
    };
    let lit: Element | null = null;
    const mirror = (active: string | null) => {
      lit?.removeAttribute("data-lit");
      lit =
        active?.startsWith("mission:") === true
          ? document.getElementById(`project-${active.slice(8)}`)
          : null;
      lit?.setAttribute("data-lit", "");
    };
    const off = sceneStore.subscribe((s, prev) => {
      if (s.active !== prev.active) mirror(s.active);
    });
    list.addEventListener("pointerover", over);
    list.addEventListener("pointerout", out);
    list.addEventListener("focusin", over);
    list.addEventListener("focusout", out);
    return () => {
      off();
      mirror(null);
      list.removeEventListener("pointerover", over);
      list.removeEventListener("pointerout", out);
      list.removeEventListener("focusin", over);
      list.removeEventListener("focusout", out);
    };
  }, []);

  React.useEffect(
    () => () => {
      setScrub(null);
      for (const row of document.querySelectorAll("[data-future]"))
        row.removeAttribute("data-future");
    },
    []
  );

  // Play: from the first launch to today, then back to rest.
  React.useEffect(() => {
    if (!playing) return;
    const motion = document.documentElement.dataset.motion !== "off";
    let frame = 0;
    let timer = 0;
    if (motion) {
      const begin = performance.now();
      const tick = (now: number) => {
        const f = Math.min(1, (now - begin) / PLAY_MS);
        if (f >= 1) {
          setValue(null);
          setPlaying(false);
          return;
        }
        setValue(Math.round(start + f * span));
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    } else {
      let m = start;
      timer = window.setInterval(() => {
        m += 12;
        if (m >= end) {
          setValue(null);
          setPlaying(false);
        } else setValue(m);
      }, STEP_MS);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, [playing, start, span, end]);

  const readout = `${t < 0 ? "Pre-launch" : elapsed(t)} · ${monthLabel({ t0, now: end, phases: [], pre: null }, t)}`;

  return (
    <div className="clock">
      <button
        type="button"
        className="clock-play"
        aria-pressed={playing}
        onClick={() => {
          // Play starts from the first launch; Hold keeps the date reached.
          if (!playing) setValue(start);
          setPlaying(!playing);
        }}
      >
        <i aria-hidden data-playing={playing ? "" : undefined} />
        {playing ? "Hold" : "Play"}
        <span className="sr-only"> the manifest from the first launch</span>
      </button>
      <div className="clock-track">
        <p className="clock-readout" aria-live="off">
          <span className="text-ink">MET {readout}</span>
          <span>
            <b className="font-semibold text-signal">{flown}</b> of {total} in
            orbit
          </span>
        </p>
        <div className="clock-rail">
          <div aria-hidden className="clock-marks">
            {launches.map((launch) => {
              const m = launch.year * 12 - t0;
              return (
                <span
                  key={launch.year}
                  style={{ left: `${at(m)}%` }}
                  data-on={launch.year <= year ? "" : undefined}
                >
                  <b>{launch.year}</b>
                  {launch.codes.map((code) => (
                    <i key={code} />
                  ))}
                </span>
              );
            })}
            <span className="clock-t0" style={{ left: `${at(0)}%` }}>
              <b>T-0</b>
            </span>
          </div>
          <input
            type="range"
            min={start}
            max={end}
            step={1}
            value={t}
            aria-label="Mission clock: the manifest as of this date"
            aria-valuetext={`${readout}, ${flown} of ${total} missions in orbit`}
            onChange={(e) => {
              setPlaying(false);
              const next = Number(e.currentTarget.value);
              setValue(next >= end ? null : next);
            }}
            className="clock-input"
          />
        </div>
      </div>
    </div>
  );
}
