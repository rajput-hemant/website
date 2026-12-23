"use client";

import * as React from "react";
import { dropNeedle, spin } from "@/flavors/runout/lib/deck";
import type { Side } from "@/flavors/runout/lib/release";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";
import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

export type NeedleTrack = {
  code: string;
  side: Side;
  id: string;
  name: string;
};

/** After a jump, the needle ignores the sections it passes on the way, for this long (ms). */
const JUMP_LOCK_MS = 900;
/** The record is told the reader is scrolling at most this often (ms). */
const SPIN_EVERY_MS = 250;
/** Sideways drag on the tonearm that moves the needle one track (px). */
const PX_PER_TRACK = 64;

const motionOn = () => document.documentElement.dataset.motion === "on";

/**
 * Plays the sleeve notes. The section being read is the track under the
 * needle (and the side that is up); scrolling them keeps the record
 * turning for a few seconds. The needle is also a control: a range input
 * ("Needle on track") that the tonearm drives by drag, so dropping the
 * needle on a band jumps to that section. Swinging the arm inwards, as a
 * record plays, moves on through the tracks.
 */
export function NeedleDrive({
  tracks,
  surfaceSelector,
}: {
  tracks: readonly NeedleTrack[];
  surfaceSelector: string;
}) {
  const ids = React.useMemo(() => tracks.map((t) => t.id), [tracks]);
  // A high line: the needle moves on once a section has mostly been read,
  // not as soon as the next one shows under a short one.
  const { index } = useSectionProgress(ids, { line: 0.22 });
  const lockUntil = React.useRef(0);
  const [jumped, setJumped] = React.useState(-1);
  const last = Math.max(0, tracks.length - 1);
  const shown = jumped >= 0 ? jumped : Math.max(0, index);

  // The section being read drops the needle, unless a jump is still travelling.
  React.useEffect(() => {
    if (index < 0 || performance.now() < lockUntil.current) return;
    setJumped(-1);
    const track = tracks[index];
    if (track) dropNeedle(track.code, track.side);
  }, [index, tracks]);

  // Lift the needle when the notes are left behind.
  React.useEffect(() => () => dropNeedle(null), []);

  // Scrolling the notes turns the record.
  React.useEffect(() => {
    let lastSpin = 0;
    const onScroll = () => {
      const now = performance.now();
      if (now - lastSpin < SPIN_EVERY_MS) return;
      lastSpin = now;
      spin(now);
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  const jump = (to: number) => {
    const track = tracks[to];
    if (!track) return;
    lockUntil.current = performance.now() + JUMP_LOCK_MS;
    setJumped(to);
    dropNeedle(track.code, track.side);
    document.getElementById(track.id)?.scrollIntoView({
      behavior: motionOn() ? "smooth" : "auto",
      block: "start",
    });
  };

  // The control: a range in track order, for keys and screen readers.
  const needle = useDragValue({
    min: 0,
    max: last,
    value: shown,
    onChange: jump,
  });
  // The tonearm drives the same jump by drag: swinging it inwards, to the
  // left over the record, moves on through the tracks, a track a short
  // pull apart.
  const arm = useDragValue({
    min: 0,
    max: last,
    value: last - shown,
    onChange: (value) => jump(last - value),
    axis: "x",
    span: PX_PER_TRACK * Math.max(1, last),
  });

  // The track list marks the track under the needle.
  const currentId = tracks[shown]?.id;
  React.useEffect(() => {
    if (!currentId) return;
    const row = document.querySelector(
      `.tracklist a[href="#${CSS.escape(currentId)}"]`
    );
    row?.setAttribute("aria-current", "true");
    return () => row?.removeAttribute("aria-current");
  }, [currentId]);

  const { surfaceRef } = arm;
  React.useEffect(() => {
    const el = document.querySelector<HTMLElement>(surfaceSelector);
    surfaceRef(el);
    el?.toggleAttribute("data-armed", tracks.length > 1);
    return () => {
      el?.removeAttribute("data-armed");
      surfaceRef(null);
    };
  }, [surfaceRef, surfaceSelector, tracks.length]);

  if (tracks.length < 2) return null;
  const current = tracks[shown];
  return (
    <label className="needle-range">
      <span className="mono">Needle</span>
      <input
        {...needle.inputProps}
        type="range"
        aria-label="Needle on track"
        aria-valuetext={
          current ? `${current.code}, ${current.name}` : undefined
        }
      />
      <span aria-hidden className="mono text-ink">
        {current?.code}
      </span>
    </label>
  );
}
