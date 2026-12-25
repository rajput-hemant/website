"use client";

import * as React from "react";
import { dropNeedle, placeNeedle, spin } from "@/flavors/runout/lib/deck";
import {
  bandAt,
  cutAt,
  cutStop,
  namedIn,
  NEEDLE_STEPS,
  notesEdge,
  readingAt,
  scrolledT,
  stepStop,
  stopsOf,
  type NeedleBand,
  type NeedleCut,
  type NeedleNote,
} from "@/flavors/runout/lib/needle";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";
import {
  useRangeScrub,
  valueAt,
} from "@/components/semantic/showcase/use-range-scrub";
import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

/** After the notes are moved for the needle, the scroll they make is ignored for this long (ms). */
const FOLLOW_LOCK_MS = 1200;
/** The record is told the reader is scrolling at most this often (ms). */
const SPIN_EVERY_MS = 250;
/** The tonearm's whole swing, in px of drag per px of the grip's width. */
const SWING_PER_WIDTH = 1.6;
/** The reading line, as a fraction of the viewport from the top. */
const LINE = 0.22;

/**
 * Where the reading line is against the notes as a whole: above the first
 * (-1), within (0) or past the last (1). The section hook names a note
 * even when none is under the line, so past the end or back at the top
 * this says where the needle belongs. Measured on scroll and resize only.
 */
function useNotesEdge(
  firstId: string | undefined,
  lastId: string | undefined
): -1 | 0 | 1 {
  const [edge, setEdge] = React.useState<-1 | 0 | 1>(-1);
  React.useEffect(() => {
    const first = firstId ? document.getElementById(firstId) : null;
    const last = lastId ? document.getElementById(lastId) : null;
    if (!first || !last) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      setEdge(
        notesEdge(
          first.getBoundingClientRect().top,
          last.getBoundingClientRect().bottom,
          innerHeight * LINE
        )
      );
    };
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(measure);
    };
    measure();
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule, { passive: true });
    return () => {
      removeEventListener("scroll", schedule);
      removeEventListener("resize", schedule);
      if (frame !== 0) cancelAnimationFrame(frame);
    };
  }, [firstId, lastId]);
  return edge;
}

const motionOn = () => document.documentElement.dataset.motion === "on";
/** Wide, the deck stands beside the notes and stays while they scroll. */
const deckBesideNotes = () => matchMedia("(width >= 64rem)").matches;

/**
 * Plays the sleeve notes. The needle travels the whole record, side A's
 * bands then side B's (the stack, as on every sleeve), and the notes are
 * laid along the same travel, sentence by sentence (lib/needle.ts); the
 * tracks are those sentences. It is a native range ("Needle"), which the
 * tonearm drives by drag and the track list by click; the arrow keys step
 * it a sentence, Page Up and Page Down a track.
 *
 * Scrolling the notes moves the needle with the reading, and turns the
 * record for a few seconds. Moving the needle never scrolls the page
 * while the arm is held: the readout under the deck shows what is under
 * the stylus, and the notes mark it. Only once the arm is let go, and only
 * where the deck stands beside the notes and stays in view, are the notes
 * brought to the sentence if it is off screen.
 */
export function NeedleDrive({
  bands,
  notes,
  cuts,
  surfaceSelector,
}: {
  bands: readonly NeedleBand[];
  notes: readonly NeedleNote[];
  cuts: readonly NeedleCut[];
  surfaceSelector: string;
}) {
  const ids = React.useMemo(() => notes.map((n) => n.id), [notes]);
  const stops = React.useMemo(() => stopsOf(notes), [notes]);
  // A high line: the needle moves on once a sentence has mostly been read.
  const { index, progress } = useSectionProgress(ids, {
    line: LINE,
    steps: 50,
  });
  const edge = useNotesEdge(ids[0], ids.at(-1));
  const scrolled = scrolledT(notes, edge, index, progress);
  /** Where the reader set the needle by hand, until they scroll the notes again. */
  const [held, setHeld] = React.useState<number | null>(null);
  const lockUntil = React.useRef(0);
  const t = held ?? scrolled;
  const value = Math.round(t * NEEDLE_STEPS);

  // A scroll of the reader's own lets go of the hand-set needle.
  const scrollKey = `${edge}:${index}:${progress}`;
  const lastScroll = React.useRef(scrollKey);
  React.useEffect(() => {
    if (scrollKey === lastScroll.current) return;
    lastScroll.current = scrollKey;
    if (performance.now() >= lockUntil.current) setHeld(null);
  }, [scrollKey]);

  // The needle on the record: its band, and how far into it.
  React.useEffect(() => {
    const { index: b, at } = bandAt(bands.length, t);
    const band = bands[b];
    if (band) placeNeedle(band.code, band.side, at, t);
  }, [bands, t]);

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

  const setBy = (next: number) =>
    setHeld(Math.min(1, Math.max(0, next / NEEDLE_STEPS)));

  // The control: a range along the travel, for keys and screen readers.
  const needle = useDragValue({
    min: 0,
    max: NEEDLE_STEPS,
    value,
    onChange: setBy,
  });

  // A finger on the range acts only on a tap or a sideways drag, so a
  // swipe up or down that starts on it scrolls the notes instead.
  const scrub = useRangeScrub({
    onScrub: (share) => setBy(valueAt(share, 0, NEEDLE_STEPS)),
  });

  // The tonearm drives the same travel by drag: swinging it inwards, to
  // the left over the record, plays on. The whole swing is a little more
  // than the grip is wide, so a short pull moves a sentence or two.
  const [span, setSpan] = React.useState(320);
  const arm = useDragValue({
    min: 0,
    max: NEEDLE_STEPS,
    value: NEEDLE_STEPS - value,
    onChange: (v) => setBy(NEEDLE_STEPS - v),
    axis: "x",
    span,
  });

  const { surfaceRef } = arm;
  React.useEffect(() => {
    const el = document.querySelector<HTMLElement>(surfaceSelector);
    surfaceRef(el);
    el?.toggleAttribute("data-armed", true);
    const observer =
      el && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(([entry]) => {
            const width = entry?.contentRect.width ?? 0;
            if (width > 0) setSpan(Math.round(width * SWING_PER_WIDTH));
          })
        : null;
    if (el) observer?.observe(el);
    // The grip is a narrow sector: a quick pull leaves it before its first
    // move. A mouse or pen press holds the pointer from the start (a finger
    // is held by the browser already), so the drag and its release stay
    // with the arm wherever they land. The grip takes no clicks.
    const hold = (event: PointerEvent) => {
      if (event.button !== 0 || event.pointerType === "touch") return;
      try {
        el?.setPointerCapture(event.pointerId);
      } catch {
        // The pointer is already gone.
      }
    };
    el?.addEventListener("pointerdown", hold);
    return () => {
      el?.removeEventListener("pointerdown", hold);
      observer?.disconnect();
      el?.removeAttribute("data-armed");
      surfaceRef(null);
    };
  }, [surfaceRef, surfaceSelector]);

  // Let go of the arm: where the deck stays beside the notes, bring the
  // sentence under the needle into view if it is off screen. Never while
  // held, and never on a narrow screen, where it would scroll the deck away.
  const reading = readingAt(notes, t);
  const noteId = notes[reading.note]?.id;
  const wasDragging = React.useRef(false);
  React.useEffect(() => {
    const was = wasDragging.current;
    wasDragging.current = arm.dragging;
    if (!was || arm.dragging || !noteId || !deckBesideNotes()) return;
    const el = document.getElementById(noteId);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < innerHeight && rect.bottom > 0) return;
    lockUntil.current = performance.now() + FOLLOW_LOCK_MS;
    el.scrollIntoView({
      behavior: motionOn() ? "smooth" : "auto",
      block: "nearest",
    });
  }, [arm.dragging, noteId]);

  // A track drops the needle at the start of its sentence, without leaving the deck.
  React.useEffect(() => {
    const list = document.querySelector<HTMLElement>(".tracklist");
    if (!list) return;
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const row = event.target.closest<HTMLElement>("[data-cut]");
      const cut = cuts[Number(row?.dataset.cut ?? Number.NaN)];
      if (!row || !cut) return;
      event.preventDefault();
      setHeld(cut.t);
    };
    list.addEventListener("click", onClick);
    return () => list.removeEventListener("click", onClick);
  }, [cuts]);

  // The track list marks the track under the needle.
  const cutIndex = cutAt(cuts, reading);
  React.useEffect(() => {
    const row = document.querySelector(`.tracklist [data-cut="${cutIndex}"]`);
    row?.setAttribute("aria-current", "true");
    return () => row?.removeAttribute("aria-current");
  }, [cutIndex]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const key = event.key;
    if (key === "PageUp" || key === "PageDown") {
      event.preventDefault();
      setHeld(cutStop(cuts, t, key === "PageDown" ? 1 : -1));
      return;
    }
    const dir =
      key === "ArrowRight" || key === "ArrowUp"
        ? 1
        : key === "ArrowLeft" || key === "ArrowDown"
          ? -1
          : 0;
    if (dir === 0) return;
    event.preventDefault();
    setHeld(stepStop(stops, t, dir));
  };

  const cut = cuts[cutIndex];
  const note = notes[reading.note];
  // A tool of the stack is only named with a sentence that names it.
  const named = namedIn(note?.sentences[reading.sentence] ?? "", bands)
    .map((i) => bands[i]?.name)
    .filter(Boolean);
  const valueText = [
    cut ? `track ${cut.code}` : "",
    note
      ? `reading ${note.title}, sentence ${reading.sentence + 1} of ${note.sentences.length}`
      : "",
    named.length > 0 ? `names ${named.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join("; ");

  return (
    <label className="needle-range">
      <span className="mono">Needle</span>
      <span className="needle-track" {...scrub}>
        <input
          {...needle.inputProps}
          onKeyDown={onKeyDown}
          type="range"
          aria-label="Needle"
          aria-valuetext={valueText}
        />
      </span>
      <span aria-hidden className="mono text-ink">
        {cut?.code}
      </span>
    </label>
  );
}
